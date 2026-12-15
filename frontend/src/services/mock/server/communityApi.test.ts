import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CreateOfferInput } from '../../../types/item.ts';
import { asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';
import { state } from './serverState.ts';

/*
 * Seed of Korunní 48: Lenka (flat 4.02) and Pavel (flat 2.04, shared with Petr) wait for verification;
 * Martin is the only local administrator; Věra moved out and has no loans.
 */
const LENKA_REQUEST = 'membership-seed-1';
const PAVEL_REQUEST = 'membership-seed-2';

/** Deactivates a resident as Martin (the endpoint answers with no body). */
function deactivate(userId: string): void {
  asUser('martin', (server) => {
    server.deactivateResident(userId);
  });
}

const VERAS_IRON: CreateOfferInput = {
  title: 'Napařovací žehlička',
  categoryId: 'household',
  description: 'Funkční, s nádobkou na vodu.',
  pickupLocation: 'Byt 6.03',
  illustration: 'box',
  imageUrl: null,
  dailyFee: 0,
  deposit: 0,
  maxLoanDays: 5,
  publish: true,
};

describe('UC16 – verification of new neighbours', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists the waiting neighbours, oldest first, with a warning about an occupied flat', () => {
    const queue = asUser('martin', (server) => server.listMembershipRequests());
    expect(queue.map((member) => [member.fullName, member.isFlatOccupied])).toEqual([
      ['Lenka Benešová', false],
      ['Pavel Dvořák', true],
    ]);
    expect(queue[0]?.email).toBe('lenka.benesova@seznam.cz');
    expect(asUser('martin', (server) => server.getNavigationCounts()).communityRequests).toBe(2);
  });

  it('approves a neighbour, who gets the catalog at once', () => {
    asUser('martin', (server) => server.approveMembership(LENKA_REQUEST, { expectedVersion: 1 }));
    expect(asUser('lenka', (server) => server.getCurrentUser()).status).toBe('VERIFIED_RESIDENT');
    expect(asUser('lenka', (server) => server.getHouseRules()).buildingId).toBe('korunni-48');
    expect(state.db.auditLog[0]).toMatchObject({ action: 'MEMBERSHIP_APPROVED', actorId: 'martin', subjectId: 'lenka' });
  });

  it('rejects with a reason only', () => {
    expect(
      errorCodeOf(() => asUser('martin', (server) => server.rejectMembership(PAVEL_REQUEST, { expectedVersion: 1, reason: ' ' }))),
    ).toBe('VALIDATION_FAILED');
    asUser('martin', (server) =>
      server.rejectMembership(PAVEL_REQUEST, { expectedVersion: 1, reason: 'V bytě 2.04 bydlí jen rodina Dvořákova.' }),
    );
    expect(asUser('pavel', (server) => server.getMyRegistration()).request).toMatchObject({ status: 'REJECTED' });
    expect(asUser('pavel', (server) => server.getCurrentUser()).status).toBe('REJECTED');
  });

  it('accepts only the first of two decisions about the same neighbour (two administrators)', () => {
    asUser('martin', (server) => server.approveMembership(LENKA_REQUEST, { expectedVersion: 1 }));
    expect(
      errorCodeOf(() => asUser('martin', (server) => server.rejectMembership(LENKA_REQUEST, { expectedVersion: 1, reason: 'Ne' }))),
    ).toBe('STALE_VERSION');
    expect(errorCodeOf(() => asUser('martin', (server) => server.approveMembership(LENKA_REQUEST, { expectedVersion: 2 })))).toBe(
      'INVALID_STATE',
    );
  });

  it('keeps the queue to the administrator of the building', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.listMembershipRequests()))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('lucie', (server) => server.approveMembership(LENKA_REQUEST, { expectedVersion: 1 })))).toBe(
      'NOT_FOUND',
    );
  });

  it('replaces the invite code; a stale page cannot replace it twice', () => {
    const before = asUser('martin', (server) => server.getInviteCode());
    const after = asUser('martin', (server) => server.regenerateInviteCode({ expectedVersion: before.version }));
    expect(after.code).toMatch(/^KORUNNI-[A-Z2-9]{4}$/);
    expect(after.code).not.toBe(before.code);
    expect(errorCodeOf(() => asUser('martin', (server) => server.regenerateInviteCode({ expectedVersion: before.version })))).toBe(
      'STALE_VERSION',
    );
  });
});

describe('UC16 – residents who moved out', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists the residents with their roles and running loans', () => {
    const { residents, adminCount } = asUser('martin', (server) => server.getBuildingCommunity());
    expect(adminCount).toBe(1);
    expect(residents.find((entry) => entry.resident.id === 'martin')?.isAdmin).toBe(true);
    expect(residents.find((entry) => entry.resident.id === 'jana')?.hasOpenLoans).toBe(true);
    expect(residents.find((entry) => entry.resident.id === 'vera')?.hasOpenLoans).toBe(false);
    expect(residents.some((entry) => entry.resident.id === 'lenka')).toBe(false);
  });

  it('deactivates a resident without loans: no access, offers paused, locks released', () => {
    const iron = asUser('vera', (server) => server.createOffer(VERAS_IRON));
    deactivate('vera');
    expect(asUser('vera', (server) => server.getCurrentUser()).status).toBe('DEACTIVATED');
    expect(errorCodeOf(() => asUser('vera', (server) => server.getMyLoans()))).toBe('ACCOUNT_NOT_VERIFIED');
    expect(state.db.items.find((item) => item.id === iron.id)?.status).toBe('PAUSED');
    expect(state.db.auditLog[0]).toMatchObject({ action: 'RESIDENT_DEACTIVATED', subjectId: 'vera' });
  });

  it('refuses residents with running loans, administrators and the administrator himself', () => {
    expect(errorCodeOf(() => {
      deactivate('jana');
    })).toBe('USER_HAS_OPEN_LOANS');
    expect(errorCodeOf(() => {
      deactivate('martin');
    })).toBe('FORBIDDEN');
    expect(errorCodeOf(() => {
      deactivate('karel');
    })).toBe('NOT_FOUND');
  });

  it('a request sent after the deactivation fails (the deactivation won the race)', () => {
    deactivate('vera');
    expect(errorCodeOf(() => asUser('vera', (server) => server.acquireLock('drill-bosch', { from: day(20), to: day(21) })))).toBe(
      'ACCOUNT_NOT_VERIFIED',
    );
  });
});

describe('UC15 – candidacies decided by the local administrator', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  const applyAs = (userId: string) => asUser(userId, (server) => server.submitCandidacy());

  it('approves an application – the resident becomes a local administrator', () => {
    const candidacy = applyAs('petr');
    expect(asUser('martin', (server) => server.getBuildingCommunity()).candidacies.map((entry) => entry.candidate.id)).toEqual(['petr']);
    asUser('martin', (server) => server.approveCandidacy(candidacy.id, { expectedVersion: 1 }));
    expect(asUser('petr', (server) => server.getCurrentUser()).role).toBe('LOCAL_ADMIN');
    expect(asUser('petr', (server) => server.listMembershipRequests())).toHaveLength(2);
  });

  it('rejects an application with a reason the candidate sees', () => {
    const candidacy = applyAs('hana');
    asUser('martin', (server) => server.rejectCandidacy(candidacy.id, { expectedVersion: 1, reason: 'Zatím jen krátce v domě.' }));
    expect(asUser('hana', (server) => server.getMyProfile()).candidacy).toMatchObject({
      status: 'REJECTED',
      rejectionReason: 'Zatím jen krátce v domě.',
    });
  });

  it('nominates a deputy, who accepts in the profile', () => {
    const nomination = asUser('martin', (server) => server.nominateAdmin('eva'));
    expect(asUser('eva', (server) => server.getNavigationCounts()).pendingNominations).toBe(1);
    expect(asUser('eva', (server) => server.getMyProfile())).toMatchObject({
      candidacy: { origin: 'NOMINATION', status: 'PENDING' },
      nominatedByName: 'Martin Král',
    });
    asUser('eva', (server) => server.respondToNomination(nomination.id, { expectedVersion: 1, accept: true }));
    expect(asUser('eva', (server) => server.getCurrentUser()).role).toBe('LOCAL_ADMIN');
    expect(errorCodeOf(() => asUser('martin', (server) => server.nominateAdmin('eva')))).toBe('INVALID_STATE');
  });

  it('does not nominate a resident with a pending candidacy twice', () => {
    asUser('martin', (server) => server.nominateAdmin('jana'));
    expect(errorCodeOf(() => asUser('martin', (server) => server.nominateAdmin('jana')))).toBe('CANDIDACY_PENDING');
    expect(errorCodeOf(() => asUser('martin', (server) => server.nominateAdmin('lenka')))).toBe('NOT_FOUND');
  });

  it('never exceeds three administrators, even with decisions at the same time', () => {
    const petr = applyAs('petr');
    const hana = applyAs('hana');
    const eva = asUser('martin', (server) => server.nominateAdmin('eva'));
    asUser('martin', (server) => server.approveCandidacy(petr.id, { expectedVersion: 1 }));
    // Petr (now an administrator, another tab) and Eva act at once; only one of them gets the last seat.
    asUser('petr', (server) => server.approveCandidacy(hana.id, { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('eva', (server) => server.respondToNomination(eva.id, { expectedVersion: 1, accept: true })))).toBe(
      'ADMIN_CAPACITY_REACHED',
    );
    expect(asUser('eva', (server) => server.getCurrentUser()).role).toBe('RESIDENT');
    expect(errorCodeOf(() => asUser('martin', (server) => server.nominateAdmin('jana')))).toBe('ADMIN_CAPACITY_REACHED');
  });

  it('cancels the candidacy of a deactivated resident', () => {
    asUser('martin', (server) => server.nominateAdmin('vera'));
    deactivate('vera');
    expect(state.db.candidacies.find((candidacy) => candidacy.userId === 'vera')?.status).toBe('CANCELLED');
  });
});
