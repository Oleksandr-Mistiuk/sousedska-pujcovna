import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { HandoverConfirmationInput, ReturnConfirmationInput } from '../../../types/loan.ts';
import { advanceDays, asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const CHECKED: HandoverConfirmationInput = {
  expectedVersion: 1,
  conditionChecked: true,
  depositReceived: true,
  defectDescription: '',
  defectPhotoUrl: null,
};

describe('My loans overview', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('splits loans by side and puts the ones needing attention first', () => {
    const { borrowed, lent } = asUser('jana', (server) => server.getMyLoans());
    expect(borrowed.map((overview) => overview.loan.status)).toEqual(['ACTIVE', 'APPROVED', 'RETURNED']);
    expect(lent).toEqual([]);
    expect(borrowed[1]?.counterpart.id).toBe('petr');
  });

  it('offers each side only the actions it may perform', () => {
    const borrowerView = asUser('jana', (server) => server.getMyLoans()).borrowed.find(
      (overview) => overview.loan.id === 'loan-101',
    );
    const ownerView = asUser('petr', (server) => server.getMyLoans()).lent.find((overview) => overview.loan.id === 'loan-101');
    expect(borrowerView?.actions).toEqual(['CANCEL', 'PROPOSE_HANDOVER', 'SEND_MESSAGE']);
    expect(ownerView?.actions).toEqual(['CONFIRM_HANDOVER', 'PROPOSE_HANDOVER', 'SEND_MESSAGE']);
  });
});

describe('UC5 – handover and start of the loan', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('starts the loan, holds the deposit and records the handover', () => {
    const loan = asUser('petr', (server) => server.confirmHandover('loan-101', CHECKED));
    expect(loan).toMatchObject({ status: 'ACTIVE', depositStatus: 'HELD', version: 2 });
    expect(loan.handedOverAt).not.toBeNull();

    const lastMessage = asUser('jana', (server) => server.getConversation('loan-101')).messages.at(-1);
    expect(lastMessage).toMatchObject({ kind: 'SYSTEM', event: { type: 'HANDOVER_CONFIRMED', deposit: 1000 } });
    expect(asUser('jana', (server) => server.getCatalogItem('tent-husky')).borrowedUntil).toBe(day(9));
  });

  it('drops the agreed pickup from the overview once the item is handed over', () => {
    const proposal = asUser('jana', (server) =>
      server.proposeHandover('loan-101', { date: day(5), time: '18:00', place: 'Byt 2.04' }),
    );
    asUser('petr', (server) => server.confirmHandoverProposal('loan-101', proposal.id));
    const before = asUser('jana', (server) => server.getMyLoans()).borrowed.find((o) => o.loan.id === 'loan-101');
    expect(before?.agreedHandover?.id).toBe(proposal.id);

    asUser('petr', (server) => server.confirmHandover('loan-101', CHECKED));
    const after = asUser('jana', (server) => server.getMyLoans()).borrowed.find((o) => o.loan.id === 'loan-101');
    expect(after?.agreedHandover).toBeNull();
  });

  it('keeps a documented defect with its photo in the conversation', () => {
    asUser('petr', (server) =>
      server.confirmHandover('loan-101', {
        ...CHECKED,
        defectDescription: ' Škrábanec na tyči ',
        defectPhotoUrl: 'data:image/jpeg;base64,AAAA',
      }),
    );
    const messages = asUser('jana', (server) => server.getConversation('loan-101')).messages.slice(-2);
    expect(messages[0]).toMatchObject({ kind: 'PHOTO', purpose: 'HANDOVER_CONDITION', caption: 'Škrábanec na tyči' });
    expect(messages[1]).toMatchObject({ kind: 'SYSTEM', event: { defectNote: 'Škrábanec na tyči' } });
  });

  it('requires the checklist to be confirmed', () => {
    const confirm = (input: Partial<HandoverConfirmationInput>) =>
      errorCodeOf(() => asUser('petr', (server) => server.confirmHandover('loan-101', { ...CHECKED, ...input })));
    expect(confirm({ conditionChecked: false })).toBe('VALIDATION_FAILED');
    expect(confirm({ depositReceived: false })).toBe('VALIDATION_FAILED');
    expect(confirm({ defectPhotoUrl: 'not-an-image' })).toBe('INVALID_IMAGE');
  });

  it('lets only the owner confirm an approved loan', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.confirmHandover('loan-101', CHECKED)))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('petr', (server) => server.confirmHandover('loan-105', CHECKED)))).toBe('INVALID_STATE');
  });

  it('refuses the handover while the previous borrower still holds the item', () => {
    // Jana has the pressure washer until tomorrow; Hana's approved loan starts in three days.
    expect(errorCodeOf(() => asUser('martin', (server) => server.confirmHandover('loan-108', CHECKED)))).toBe(
      'ITEM_STILL_LENT',
    );
  });

  it('refuses the handover after the loan period has passed', () => {
    advanceDays(10);
    expect(errorCodeOf(() => asUser('petr', (server) => server.confirmHandover('loan-101', CHECKED)))).toBe('INVALID_STATE');
  });

  it('records a handover that did not happen as a cancellation', () => {
    const loan = asUser('petr', (server) => server.cancelHandover('loan-101', { expectedVersion: 1 }));
    expect(loan).toMatchObject({ status: 'CANCELLED', depositStatus: 'VOIDED' });
    expect(asUser('hana', (server) => server.getAvailability('tent-husky', { from: day(6), to: day(6) })).days[day(6)]).toBe(
      'free',
    );
  });

  it('resolves a race between the borrower cancelling and the owner handing over', () => {
    // Both parties loaded loan-101 at version 1; the borrower is faster.
    asUser('jana', (server) => server.cancelLoan('loan-101', { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('petr', (server) => server.confirmHandover('loan-101', CHECKED)))).toBe('STALE_VERSION');

    const loan = asUser('petr', (server) => server.getMyLoans()).lent.find((overview) => overview.loan.id === 'loan-101');
    expect(loan?.loan.status).toBe('CANCELLED');
  });
});

describe('Cancelling a loan by the borrower', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('withdraws a pending request and frees its dates', () => {
    const loan = asUser('hana', (server) => server.cancelLoan('loan-106', { expectedVersion: 1 }));
    expect(loan).toMatchObject({ status: 'CANCELLED', depositStatus: 'VOIDED' });
    expect(asUser('jana', (server) => server.getAvailability('drill-bosch', { from: day(4), to: day(4) })).days[day(4)]).toBe(
      'free',
    );
  });

  it('refuses to cancel a running loan or someone else’s loan', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.cancelLoan('loan-102', { expectedVersion: 1 })))).toBe(
      'INVALID_STATE',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.cancelLoan('loan-101', { expectedVersion: 1 })))).toBe(
      'FORBIDDEN',
    );
  });
});

const RETURNED_OK: ReturnConfirmationInput = { expectedVersion: 1, conditionConfirmed: true, depositReturned: true };

describe('UC7 – return and refund of the deposit', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('ends the loan, refunds the deposit and frees the item for the next handover', () => {
    const loan = asUser('martin', (server) => server.confirmReturn('loan-102', RETURNED_OK));
    expect(loan).toMatchObject({ status: 'RETURNED', depositStatus: 'RETURNED', version: 2 });
    expect(loan.returnedAt).not.toBeNull();

    const lastMessage = asUser('jana', (server) => server.getConversation('loan-102')).messages.at(-1);
    expect(lastMessage).toMatchObject({ event: { type: 'ITEM_RETURNED', deposit: 1500, daysLate: 0 } });
    expect(asUser('martin', (server) => server.confirmHandover('loan-108', { ...CHECKED, expectedVersion: 1 })).status).toBe(
      'ACTIVE',
    );
  });

  it('counts an on-time return into the borrower reliability and offers both parties to rate', () => {
    asUser('martin', (server) => server.confirmReturn('loan-102', RETURNED_OK));
    const borrower = asUser('martin', (server) => server.getMyLoans()).lent.find((o) => o.loan.id === 'loan-102');
    expect(borrower?.counterpart).toMatchObject({ completedLoans: 3, onTimeReturnRate: 100 });
    expect(borrower?.actions).toContain('RATE');
    const borrowerView = asUser('jana', (server) => server.getMyLoans()).borrowed.find((o) => o.loan.id === 'loan-102');
    expect(borrowerView?.actions).toContain('RATE');
  });

  it('records a late return and lowers the on-time rate of the borrower', () => {
    const loan = asUser('eva', (server) => server.confirmReturn('loan-110', RETURNED_OK));
    expect(loan.status).toBe('RETURNED');
    const messages = asUser('petr', (server) => server.getConversation('loan-110')).messages;
    expect(messages.at(-1)).toMatchObject({ event: { type: 'ITEM_RETURNED', daysLate: 1 } });
    const petr = asUser('eva', (server) => server.getMyLoans()).lent.find((o) => o.loan.id === 'loan-110')?.counterpart;
    expect(petr).toMatchObject({ completedLoans: 8, onTimeReturnRate: 88 });
  });

  it('requires the checklist and lets only the owner confirm the return', () => {
    expect(
      errorCodeOf(() => asUser('martin', (server) => server.confirmReturn('loan-102', { ...RETURNED_OK, depositReturned: false }))),
    ).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => asUser('jana', (server) => server.confirmReturn('loan-102', RETURNED_OK)))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('petr', (server) => server.confirmReturn('loan-101', RETURNED_OK)))).toBe('INVALID_STATE');
  });

  it('refuses a second change based on the same version (return vs. problem report in two tabs)', () => {
    asUser('martin', (server) => server.confirmReturn('loan-102', RETURNED_OK));
    expect(
      errorCodeOf(() =>
        asUser('martin', (server) =>
          server.reportProblem('loan-102', {
            expectedVersion: 1,
            kind: 'LATE_RETURN',
            description: 'Pozdě.',
            photoUrls: [],
            claimAmount: 100,
          }),
        ),
      ),
    ).toBe('STALE_VERSION');
  });
});
