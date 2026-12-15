import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { HandoverConfirmationInput } from '../../../types/loan.ts';
import type { ProblemReportInput } from '../../../types/dispute.ts';
import { handleMockRequest } from './requestCycle.ts';
import { asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';
import { state } from './serverState.ts';

const PHOTO = 'data:image/jpeg;base64,AAAA';

/* Martin (the only local administrator) lent his washer to Jana (loan-102, deposit 1 500 Kč). */
const DAMAGE: ProblemReportInput = {
  expectedVersion: 1,
  kind: 'DAMAGE',
  description: 'Prasklá tlaková hadice.',
  photoUrls: [PHOTO],
  claimAmount: 600,
};

const HANDED_OVER: HandoverConfirmationInput = {
  expectedVersion: 1,
  conditionChecked: true,
  depositReceived: true,
  defectDescription: '',
  defectPhotoUrl: null,
};

function reportOnWasher(input: Partial<ProblemReportInput> = {}) {
  return asUser('martin', (server) => server.reportProblem('loan-102', { ...DAMAGE, ...input }));
}

/** Petr hands the tent over to Jana and reports a problem – Martin is not a party. */
function reportOnTent() {
  asUser('petr', (server) => server.confirmHandover('loan-101', HANDED_OVER));
  return asUser('petr', (server) => server.reportProblem('loan-101', { ...DAMAGE, expectedVersion: 2, claimAmount: 300 }));
}

function janasWasherLoan() {
  return asUser('jana', (server) => server.getMyLoans()).borrowed.find((overview) => overview.loan.id === 'loan-102');
}

describe('UC9 – reporting a problem', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('holds the deposit, opens a dispute and asks the borrower to respond', () => {
    const summary = reportOnWasher();
    expect(summary.dispute).toMatchObject({ status: 'OPEN', claimAmount: 600, deposit: 1500, evidence: [{ imageUrl: PHOTO }] });

    const overview = janasWasherLoan();
    expect(overview?.loan).toMatchObject({ status: 'DISPUTE', depositStatus: 'DISPUTED' });
    expect(overview?.loan.returnedAt).not.toBeNull();
    expect(overview?.dispute?.actions).toEqual(['ACCEPT_CLAIM', 'SUBMIT_TO_ARBITRATION']);
    expect(asUser('jana', (server) => server.getNavigationCounts()).loansNeedingAction).toBe(1);
    // The item is back with the owner, so the next borrower can get it.
    expect(asUser('martin', (server) => server.confirmHandover('loan-108', HANDED_OVER)).status).toBe('ACTIVE');
  });

  it('validates the claim and the photos', () => {
    expect(errorCodeOf(() => reportOnWasher({ claimAmount: 1600 }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => reportOnWasher({ claimAmount: 0 }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => reportOnWasher({ photoUrls: [] }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => reportOnWasher({ photoUrls: [PHOTO, PHOTO, PHOTO, PHOTO] }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => reportOnWasher({ photoUrls: ['not-an-image'] }))).toBe('INVALID_IMAGE');
    expect(reportOnWasher({ kind: 'LATE_RETURN', photoUrls: [] }).dispute.status).toBe('OPEN');
  });

  it('lets only the owner report a problem of a running loan', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.reportProblem('loan-102', DAMAGE)))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('petr', (server) => server.reportProblem('loan-101', DAMAGE)))).toBe('INVALID_STATE');
  });

  it('closes the dispute by agreement when the borrower accepts the claim', () => {
    const { dispute } = reportOnWasher();
    const summary = asUser('jana', (server) => server.acceptClaim(dispute.id, { expectedVersion: 1 }));
    expect(summary.dispute).toMatchObject({
      status: 'RESOLVED',
      resolution: { level: 'AGREEMENT', ownerAmount: 600, borrowerAmount: 900 },
    });
    expect(summary.actions).toEqual([]);
    expect(janasWasherLoan()?.loan).toMatchObject({ status: 'RESOLVED', depositStatus: 'SETTLED' });
    expect(errorCodeOf(() => asUser('martin', (server) => server.acceptClaim(dispute.id, { expectedVersion: 2 })))).toBe(
      'INVALID_STATE',
    );
  });

  it('keeps the dispute private to its parties', () => {
    const { dispute } = reportOnWasher();
    expect(errorCodeOf(() => asUser('hana', (server) => server.acceptClaim(dispute.id, { expectedVersion: 1 })))).toBe(
      'NOT_FOUND',
    );
  });
});

describe('UC9/UC10 – routing to an independent arbiter', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('requires the statement of the borrower', () => {
    const { dispute } = reportOnTent();
    expect(
      errorCodeOf(() => asUser('jana', (server) => server.submitToArbitration(dispute.id, { expectedVersion: 1, statement: '' }))),
    ).toBe('VALIDATION_FAILED');
  });

  it('assigns the local administrator when he is not a party', () => {
    const { dispute } = reportOnTent();
    const summary = asUser('jana', (server) =>
      server.submitToArbitration(dispute.id, { expectedVersion: 1, statement: 'Stan byl už takhle.' }),
    );
    expect(summary).toMatchObject({ arbiterName: 'Martin Král', dispute: { status: 'IN_REVIEW_LOCAL', arbiterId: 'martin' } });
    expect(asUser('martin', (server) => server.getNavigationCounts()).disputesToDecide).toBe(2);
  });

  it('escalates to the global administrator when the only local administrator is a party', () => {
    const { dispute } = reportOnWasher();
    const summary = asUser('jana', (server) =>
      server.submitToArbitration(dispute.id, { expectedVersion: 1, statement: 'Hadice byla prasklá už předtím.' }),
    );
    expect(summary.dispute).toMatchObject({
      status: 'ESCALATED_GLOBAL',
      arbiterId: null,
      escalation: { reason: 'CONFLICT_OF_INTEREST' },
    });
    expect(asUser('martin', (server) => server.listBuildingDisputes()).find((e) => e.dispute.id === dispute.id)).toMatchObject({
      isConflictOfInterest: true,
      canDecide: false,
    });
    expect(errorCodeOf(() => asUser('martin', (server) => server.getDisputeDetail(dispute.id)))).toBe('CONFLICT_OF_INTEREST');
    expect(asUser('klara', (server) => server.listEscalatedDisputes()).map((entry) => entry.dispute.id)).toContain(dispute.id);
    expect(asUser('klara', (server) => server.getNavigationCounts()).escalatedDisputes).toBe(1);
  });

  it('escalates when the building has no local administrator at all', () => {
    const { dispute } = reportOnTent();
    handleMockRequest(() => {
      const martin = state.db.users.find((user) => user.id === 'martin');
      if (martin) martin.role = 'RESIDENT';
    });
    const summary = asUser('petr', (server) => server.submitToArbitration(dispute.id, { expectedVersion: 1, statement: '' }));
    expect(summary.dispute.escalation?.reason).toBe('NO_LOCAL_ADMIN');
  });

  it('accepts only one of two competing responses of the parties (concurrency)', () => {
    const { dispute } = reportOnTent();
    asUser('petr', (server) => server.submitToArbitration(dispute.id, { expectedVersion: 1, statement: '' }));
    expect(errorCodeOf(() => asUser('jana', (server) => server.acceptClaim(dispute.id, { expectedVersion: 1 })))).toBe(
      'STALE_VERSION',
    );
  });

  it('records every step in the audit log', () => {
    const { dispute } = reportOnWasher();
    asUser('jana', (server) => server.submitToArbitration(dispute.id, { expectedVersion: 1, statement: 'Nesouhlasím.' }));
    const actions = state.db.auditLog.filter((entry) => 'disputeId' in entry && entry.disputeId === dispute.id).map((entry) => entry.action);
    expect(actions).toEqual(['DISPUTE_ESCALATED', 'DISPUTE_OPENED']);
  });
});
