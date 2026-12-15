import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CANDIDACY_REVIEW_DAYS } from '../../../utils/adminPolicy.ts';
import { advanceDays, asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';
import { state } from './serverState.ts';

/* Seed: Petr (7 loans, ★ 4.9) and Hana (3 loans, ★ 5) meet the conditions, Jana (2 loans) does not. */

describe('UC15 – profile and application for the administrator role', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('shows the published reviews only and the conditions of the candidacy', () => {
    const profile = asUser('jana', (server) => server.getMyProfile());
    expect(profile).toMatchObject({ buildingName: 'Bytový dům Korunní 48', adminCount: 1, candidacy: null });
    // Eva's review of Jana is still blind (UC8); only Martin's older one is published.
    expect(profile.reviews.map((entry) => [entry.authorName, entry.review.stars])).toEqual([['Martin Král', 5]]);
    expect(profile.criteria.map((criterion) => [criterion.kind, criterion.isMet])).toEqual([
      ['VERIFIED', true],
      ['COMPLETED_LOANS', false],
      ['RATING', true],
      ['NO_LOST_DISPUTES', true],
      ['ADMIN_CAPACITY', true],
    ]);
  });

  it('refuses an application when a condition is not met – the server checks it again', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.submitCandidacy()))).toBe('CANDIDACY_CRITERIA_NOT_MET');
    expect(errorCodeOf(() => asUser('martin', (server) => server.submitCandidacy()))).toBe('INVALID_STATE');
  });

  it('counts a dispute lost as a borrower as an incident', () => {
    asUser('martin', (server) =>
      server.decideDispute('dispute-1', { expectedVersion: 1, ownerAmount: 500, justification: 'Škrábanec je na fotce.' }),
    );
    const ondrej = asUser('ondrej', (server) => server.getMyProfile());
    expect(ondrej.criteria.find((criterion) => criterion.kind === 'NO_LOST_DISPUTES')).toMatchObject({ isMet: false, actual: 1 });
  });

  it('submits one application at a time and lists it for the local administrator', () => {
    asUser('petr', (server) => server.submitCandidacy());
    expect(asUser('petr', (server) => server.getMyProfile()).candidacy).toMatchObject({ status: 'PENDING', origin: 'APPLICATION' });
    expect(errorCodeOf(() => asUser('petr', (server) => server.submitCandidacy()))).toBe('CANDIDACY_PENDING');
    expect(asUser('martin', (server) => server.getNavigationCounts()).communityRequests).toBe(3);
    expect(state.db.auditLog[0]).toMatchObject({ action: 'CANDIDACY_SUBMITTED', actorId: 'petr' });
  });

  it('declines a nomination; a second answer from another tab is refused', () => {
    const nomination = asUser('martin', (server) => server.nominateAdmin('jana'));
    asUser('jana', (server) => server.respondToNomination(nomination.id, { expectedVersion: 1, accept: false }));
    expect(asUser('jana', (server) => server.getCurrentUser()).role).toBe('RESIDENT');
    expect(
      errorCodeOf(() => asUser('jana', (server) => server.respondToNomination(nomination.id, { expectedVersion: 1, accept: true }))),
    ).toBe('STALE_VERSION');
    expect(
      errorCodeOf(() => asUser('petr', (server) => server.respondToNomination(nomination.id, { expectedVersion: 2, accept: true }))),
    ).toBe('NOT_FOUND');
  });
});

describe('UC15 – candidacies decided by the global administrator', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('decides applications of a building without an administrator or after the review period', () => {
    const overview = asUser('klara', (server) => server.getPlatformOverview());
    expect(overview.candidacies.map((entry) => [entry.candidate.id, entry.globalReason])).toEqual([
      ['radek', 'NO_LOCAL_ADMIN'],
      ['karel', 'LOCAL_ADMIN_INACTIVE'],
    ]);
    expect(asUser('klara', (server) => server.getNavigationCounts()).candidaciesToReview).toBe(2);

    asUser('klara', (server) => server.approveCandidacy('candidacy-seed-1', { expectedVersion: 1 }));
    expect(asUser('radek', (server) => server.getCurrentUser()).role).toBe('LOCAL_ADMIN');
    expect(state.db.auditLog[0]).toMatchObject({ action: 'CANDIDACY_APPROVED', actorId: 'klara', buildingId: 'slezska-7' });
  });

  it('leaves a fresh application to the local administrators', () => {
    const candidacy = asUser('petr', (server) => server.submitCandidacy());
    expect(errorCodeOf(() => asUser('klara', (server) => server.approveCandidacy(candidacy.id, { expectedVersion: 1 })))).toBe(
      'NOT_FOUND',
    );
    advanceDays(CANDIDACY_REVIEW_DAYS);
    asUser('klara', (server) => server.approveCandidacy(candidacy.id, { expectedVersion: 1 }));
    expect(asUser('petr', (server) => server.getCurrentUser()).role).toBe('LOCAL_ADMIN');
  });

  it('lets the late local administrator and the global administrator decide only once', () => {
    asUser('lucie', (server) => server.rejectCandidacy('candidacy-seed-2', { expectedVersion: 1, reason: 'Dům má správce.' }));
    expect(errorCodeOf(() => asUser('klara', (server) => server.approveCandidacy('candidacy-seed-2', { expectedVersion: 1 })))).toBe(
      'STALE_VERSION',
    );
    expect(errorCodeOf(() => asUser('klara', (server) => server.approveCandidacy('candidacy-seed-2', { expectedVersion: 2 })))).toBe(
      'INVALID_STATE',
    );
    expect(asUser('klara', (server) => server.getPlatformOverview()).candidacies).toHaveLength(1);
  });
});
