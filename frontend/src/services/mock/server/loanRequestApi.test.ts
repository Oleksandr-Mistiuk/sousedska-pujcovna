import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const V1 = { expectedVersion: 1 };

describe('UC3 – owner decides loan requests', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists pending requests by start date with their conflicts', () => {
    const { pending } = asUser('petr', (server) => server.getLoanRequestsOverview());
    expect(pending.map((request) => request.loan.id)).toEqual(['loan-106', 'loan-107', 'loan-105']);

    const [hana, , ondrej] = pending;
    expect(hana?.conflicts).toEqual([expect.objectContaining({ kind: 'PENDING_LOAN', isBlocking: false })]);
    expect(ondrej?.conflicts).toEqual([expect.objectContaining({ kind: 'OWNER_BLOCK', isBlocking: true })]);
  });

  it('approves a request and turns the overlapping one into a blocking conflict', () => {
    const approved = asUser('petr', (server) => server.approveLoanRequest('loan-106', V1));
    expect(approved).toMatchObject({ status: 'APPROVED', version: 2 });

    const { pending, resolvedToday } = asUser('petr', (server) => server.getLoanRequestsOverview());
    const jan = pending.find((request) => request.loan.id === 'loan-107');
    expect(jan?.conflicts).toEqual([expect.objectContaining({ kind: 'APPROVED_LOAN', isBlocking: true })]);
    expect(resolvedToday.map((request) => request.decision)).toEqual(['APPROVED']);

    expect(errorCodeOf(() => asUser('petr', (server) => server.approveLoanRequest('loan-107', V1)))).toBe('LOAN_CONFLICT');
  });

  it('refuses to approve a request that collides with the owner’s own use', () => {
    expect(errorCodeOf(() => asUser('petr', (server) => server.approveLoanRequest('loan-105', V1)))).toBe('LOAN_CONFLICT');
  });

  it('rejects a request and voids the deposit', () => {
    const rejected = asUser('petr', (server) => server.rejectLoanRequest('loan-105', V1));
    expect(rejected).toMatchObject({ status: 'REJECTED', depositStatus: 'VOIDED' });
    const conversation = asUser('ondrej', (server) => server.getConversation('loan-105'));
    expect(conversation.messages.at(-1)).toMatchObject({ kind: 'SYSTEM', event: { type: 'REQUEST_REJECTED' } });
  });

  it('accepts only one of two concurrent decisions on the same version (optimistic versioning)', () => {
    // Two tabs of the owner loaded the request at version 1.
    asUser('petr', (server) => server.approveLoanRequest('loan-106', V1));
    expect(errorCodeOf(() => asUser('petr', (server) => server.rejectLoanRequest('loan-106', V1)))).toBe('STALE_VERSION');

    const decided = asUser('petr', (server) => server.getMyLoans()).lent.find((overview) => overview.loan.id === 'loan-106');
    expect(decided?.loan.status).toBe('APPROVED');
  });

  it('refuses a decision on a request that is no longer pending', () => {
    expect(errorCodeOf(() => asUser('petr', (server) => server.approveLoanRequest('loan-101', { expectedVersion: 1 })))).toBe(
      'INVALID_STATE',
    );
  });

  it('lets only the owner decide', () => {
    expect(errorCodeOf(() => asUser('hana', (server) => server.approveLoanRequest('loan-106', V1)))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('martin', (server) => server.approveLoanRequest('loan-106', V1)))).toBe('NOT_FOUND');
  });

  it('counts pending requests and approved loans waiting for a handover in the navigation', () => {
    expect(asUser('petr', (server) => server.getNavigationCounts())).toMatchObject({ pendingLoanRequests: 3, loansNeedingAction: 1 });
    expect(asUser('tomas', (server) => server.getNavigationCounts())).toMatchObject({ pendingLoanRequests: 0, loansNeedingAction: 0 });
  });
});
