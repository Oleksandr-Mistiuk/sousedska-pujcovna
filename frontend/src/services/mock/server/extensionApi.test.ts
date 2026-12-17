import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ExtensionRequestInput } from '../../../types/loan.ts';
import { advanceDays, asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

/* Jana borrowed Martin's washer until day(1); Hana has it approved from day(3). Max. 5 days. */
const WASHER_LOAN = 'loan-102';

function extendTo(to: string, expectedVersion = 1): ExtensionRequestInput {
  return { expectedVersion, to, reason: 'Nestihla jsem umýt terasu.' };
}

function washerLoanOf(userId: string) {
  return asUser(userId, (server) => server.getMyLoans());
}

describe('UC6 – extension request', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('offers the days after the return date and explains why a day cannot be chosen', () => {
    const options = asUser('jana', (server) => server.getExtensionOptions(WASHER_LOAN));
    expect(options[0]).toEqual({ date: day(2), totalDays: 5, totalFee: 500, blockedBy: null });
    expect(options[1]?.blockedBy).toBe('BOOKED');
    expect(options.slice(2).every((option) => option.blockedBy === 'BEHIND_BLOCKED')).toBe(true);
  });

  it('sends the request to the owner without reserving the extra days yet', () => {
    const loan = asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    expect(loan).toMatchObject({ to: day(1), version: 2, extension: { to: day(2), status: 'PENDING' } });

    const { extensions } = asUser('martin', (server) => server.getLoanRequestsOverview());
    expect(extensions).toHaveLength(1);
    expect(extensions[0]).toMatchObject({ newTotalFee: 500, conflicts: [] });
    expect(asUser('martin', (server) => server.getNavigationCounts()).pendingLoanRequests).toBe(1);
    expect(asUser('ondrej', (server) => server.getAvailability('washer-karcher', { from: day(2), to: day(2) })).days[day(2)]).toBe('free');
    expect(washerLoanOf('jana').borrowed[0]?.actions).not.toContain('REQUEST_EXTENSION');
  });

  it('refuses occupied days, a too long loan, a missing reason and a second pending request', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(3)))))).toBe(
      'DATES_UNAVAILABLE',
    );
    expect(
      errorCodeOf(() => asUser('jana', (server) => server.requestExtension(WASHER_LOAN, { ...extendTo(day(2)), reason: ' ' }))),
    ).toBe('VALIDATION_FAILED');

    asUser('hana', (server) => server.cancelLoan('loan-108', { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(3)))))).toBe(
      'MAX_DURATION_EXCEEDED',
    );

    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    expect(errorCodeOf(() => asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2), 2))))).toBe(
      'INVALID_STATE',
    );
  });

  it('lets only the borrower ask and only the owner decide', () => {
    expect(errorCodeOf(() => asUser('martin', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2)))))).toBe(
      'FORBIDDEN',
    );
    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    expect(errorCodeOf(() => asUser('jana', (server) => server.approveExtension(WASHER_LOAN, { expectedVersion: 2 })))).toBe(
      'FORBIDDEN',
    );
  });
});

describe('UC6 – owner decides the extension', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('moves the return date, recalculates the fee and blocks the extra days', () => {
    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    const loan = asUser('martin', (server) => server.approveExtension(WASHER_LOAN, { expectedVersion: 2 }));
    expect(loan).toMatchObject({ to: day(2), totalFee: 500, version: 3, extension: { status: 'APPROVED' } });
    expect(asUser('ondrej', (server) => server.getAvailability('washer-karcher', { from: day(2), to: day(2) })).days[day(2)]).toBe('booked');

    const messages = asUser('jana', (server) => server.getConversation(WASHER_LOAN)).messages;
    expect(messages.at(-1)).toMatchObject({ event: { type: 'EXTENSION_APPROVED', to: day(2), totalFee: 500 } });
  });

  it('keeps the original return date when rejected; the borrower may ask again', () => {
    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    const loan = asUser('martin', (server) => server.rejectExtension(WASHER_LOAN, { expectedVersion: 2 }));
    expect(loan).toMatchObject({ to: day(1), totalFee: 400, extension: { status: 'REJECTED' } });
    expect(washerLoanOf('jana').borrowed[0]?.actions).toContain('REQUEST_EXTENSION');
  });

  it('refuses the extension when another request for the same days was approved first (concurrency)', () => {
    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    // Ondřej reserves the very day the extension asks for – it is not blocked until approval.
    const lock = asUser('ondrej', (server) => server.acquireLock('washer-karcher', { from: day(2), to: day(2) }));
    const request = asUser('ondrej', (server) => server.createLoanRequest({ lockId: lock.id, note: '' }));

    const overview = asUser('martin', (server) => server.getLoanRequestsOverview());
    expect(overview.pending.find((pending) => pending.loan.id === request.id)?.conflicts).toMatchObject([
      { kind: 'PENDING_EXTENSION', isBlocking: false },
    ]);
    expect(overview.extensions[0]?.conflicts).toMatchObject([{ kind: 'PENDING_LOAN', isBlocking: false }]);

    asUser('martin', (server) => server.approveLoanRequest(request.id, { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('martin', (server) => server.approveExtension(WASHER_LOAN, { expectedVersion: 2 })))).toBe(
      'LOAN_CONFLICT',
    );
  });

  it('refuses a decision based on an outdated version (two tabs)', () => {
    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    asUser('martin', (server) => server.rejectExtension(WASHER_LOAN, { expectedVersion: 2 }));
    expect(errorCodeOf(() => asUser('martin', (server) => server.approveExtension(WASHER_LOAN, { expectedVersion: 2 })))).toBe(
      'STALE_VERSION',
    );
  });
});

describe('UC6/UC7 – overdue loans', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('marks a running loan overdue once its return date has passed', () => {
    advanceDays(2);
    const [overview] = washerLoanOf('jana').borrowed;
    expect(overview?.loan).toMatchObject({ status: 'OVERDUE', version: 2 });
    expect(overview?.actions).not.toContain('REQUEST_EXTENSION');
    const messages = asUser('jana', (server) => server.getConversation(WASHER_LOAN)).messages;
    expect(messages.filter((message) => message.kind === 'SYSTEM' && message.event.type === 'LOAN_OVERDUE')).toHaveLength(1);
  });

  it('brings an overdue loan back to active when the owner approves a pending extension', () => {
    asUser('jana', (server) => server.requestExtension(WASHER_LOAN, extendTo(day(2))));
    advanceDays(2);
    const loan = asUser('martin', (server) => server.approveExtension(WASHER_LOAN, { expectedVersion: 3 }));
    expect(loan).toMatchObject({ status: 'ACTIVE', to: day(2) });
  });
});
