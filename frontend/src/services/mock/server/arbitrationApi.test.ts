import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DisputeDecisionInput } from '../../../types/dispute.ts';
import { APPEAL_WINDOW_HOURS, LOCAL_DECISION_DEADLINE_HOURS } from '../../../utils/disputePolicy.ts';
import { advanceMinutes, asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';
import { state } from './serverState.ts';

/* Seed: Jan's projector came back damaged from Ondřej; Martin arbitrates (deposit 2 000 Kč, claim 800 Kč). */
const PROJECTOR_DISPUTE = 'dispute-1';
const DECISION: DisputeDecisionInput = { expectedVersion: 1, ownerAmount: 500, justification: 'Škrábanec je na fotce z předání.' };

function decide(input: Partial<DisputeDecisionInput> = {}) {
  return asUser('martin', (server) => server.decideDispute(PROJECTOR_DISPUTE, { ...DECISION, ...input }));
}

function projectorLoanOf(userId: string, side: 'borrowed' | 'lent') {
  return asUser(userId, (server) => server.getMyLoans())[side].find((overview) => overview.loan.id === 'loan-109');
}

describe('UC10 – case file of the local administrator', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists the disputes of the building and opens the case file with the loan conversation', () => {
    const [entry] = asUser('martin', (server) => server.listBuildingDisputes());
    expect(entry).toMatchObject({ itemTitle: 'Projektor Epson Full HD', canDecide: true, isConflictOfInterest: false });

    const detail = asUser('martin', (server) => server.getDisputeDetail(PROJECTOR_DISPUTE));
    expect(detail).toMatchObject({ canDecide: true, arbiterName: 'Martin Král', owner: { id: 'jan' }, borrower: { id: 'ondrej' } });
    expect(detail.messages.some((message) => message.kind === 'TEXT' && message.authorId === 'ondrej')).toBe(true);
  });

  it('refuses residents and keeps non-escalated disputes away from the global administrator', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.listBuildingDisputes()))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('jana', (server) => server.getDisputeDetail(PROJECTOR_DISPUTE)))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('klara', (server) => server.getDisputeDetail(PROJECTOR_DISPUTE)))).toBe('NOT_FOUND');
  });
});

describe('UC10 – decision about the deposit', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('splits the deposit, closes the loan and opens the appeal window for both parties', () => {
    const detail = decide();
    expect(detail.dispute).toMatchObject({
      status: 'RESOLVED',
      resolution: { level: 'LOCAL', ownerAmount: 500, borrowerAmount: 1500, decidedById: 'martin' },
    });
    expect(detail.canDecide).toBe(false);

    const borrowerView = projectorLoanOf('ondrej', 'borrowed');
    expect(borrowerView?.loan).toMatchObject({ status: 'RESOLVED', depositStatus: 'SETTLED' });
    expect(borrowerView?.dispute?.actions).toEqual(['APPEAL']);
    expect(projectorLoanOf('jan', 'lent')?.dispute?.actions).toEqual(['APPEAL']);
    expect(borrowerView?.actions).toContain('SEND_MESSAGE');
  });

  it('dismisses the claim when nothing is awarded – the whole deposit goes back', () => {
    const detail = decide({ ownerAmount: 0 });
    expect(detail.dispute.status).toBe('DISMISSED');
    expect(detail.loan.depositStatus).toBe('RETURNED');
  });

  it('validates the amount and requires a justification', () => {
    expect(errorCodeOf(() => decide({ ownerAmount: 2050 }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => decide({ ownerAmount: -50 }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => decide({ justification: '  ' }))).toBe('VALIDATION_FAILED');
  });

  it('accepts only the first of two decisions (two tabs)', () => {
    decide();
    expect(errorCodeOf(() => decide({ ownerAmount: 800 }))).toBe('STALE_VERSION');
  });

  it('logs the decision in the audit log', () => {
    decide();
    expect(state.db.auditLog[0]).toMatchObject({ action: 'DISPUTE_DECIDED', actorId: 'martin', disputeId: PROJECTOR_DISPUTE });
  });

  it(`escalates automatically when the arbiter does not decide within ${String(LOCAL_DECISION_DEADLINE_HOURS)} h`, () => {
    advanceMinutes(LOCAL_DECISION_DEADLINE_HOURS * 60);
    const [entry] = asUser('klara', (server) => server.listEscalatedDisputes());
    expect(entry?.dispute).toMatchObject({ status: 'ESCALATED_GLOBAL', escalation: { reason: 'LOCAL_ADMIN_INACTIVE' } });
    expect(errorCodeOf(() => decide({ expectedVersion: 2 }))).toBe('INVALID_STATE');
  });
});

describe('UC10 – appeal against the local decision', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  const appeal = (expectedVersion: number) =>
    asUser('ondrej', (server) =>
      server.appealDecision(PROJECTOR_DISPUTE, { expectedVersion, reason: 'Škrábanec tam byl.', photoUrl: 'data:image/png;base64,AA' }),
    );

  it('moves the dispute to the global administrator and holds the deposit again', () => {
    decide();
    const summary = appeal(2);
    expect(summary.dispute).toMatchObject({
      status: 'ESCALATED_GLOBAL',
      resolution: null,
      appealedResolution: { ownerAmount: 500 },
      escalation: { reason: 'APPEAL', note: 'Škrábanec tam byl.' },
    });
    expect(summary.dispute.evidence.at(-1)).toMatchObject({ stage: 'APPEAL', addedById: 'ondrej' });
    expect(projectorLoanOf('jan', 'lent')?.loan).toMatchObject({ status: 'DISPUTE', depositStatus: 'DISPUTED' });
    expect(errorCodeOf(() => appeal(3))).toBe('INVALID_STATE');
  });

  it(`closes the appeal window ${String(APPEAL_WINDOW_HOURS)} h after the decision`, () => {
    decide();
    advanceMinutes(APPEAL_WINDOW_HOURS * 60);
    expect(errorCodeOf(() => appeal(2))).toBe('APPEAL_WINDOW_CLOSED');
    expect(projectorLoanOf('ondrej', 'borrowed')?.dispute?.actions).toEqual([]);
  });
});

describe('UC17 – final decision of the global administrator', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  /** Martin decides locally, Ondřej appeals – the dispute is escalated with version 3. */
  function escalateByAppeal(): void {
    decide();
    asUser('ondrej', (server) =>
      server.appealDecision(PROJECTOR_DISPUTE, { expectedVersion: 2, reason: 'Škrábanec tam byl.', photoUrl: null }),
    );
  }

  const decideGlobally = (input: Partial<DisputeDecisionInput> = {}) =>
    asUser('klara', (server) =>
      server.decideDispute(PROJECTOR_DISPUTE, { ...DECISION, expectedVersion: 3, ownerAmount: 300, ...input }),
    );

  it('decides an escalated dispute finally – no appeal is possible', () => {
    escalateByAppeal();
    expect(asUser('klara', (server) => server.getDisputeDetail(PROJECTOR_DISPUTE)).canDecide).toBe(true);

    const detail = decideGlobally();
    expect(detail.dispute).toMatchObject({
      status: 'RESOLVED',
      resolution: { level: 'GLOBAL', ownerAmount: 300, borrowerAmount: 1700, decidedById: 'klara' },
      appealedResolution: { ownerAmount: 500 },
    });
    expect(projectorLoanOf('ondrej', 'borrowed')?.loan).toMatchObject({ status: 'RESOLVED', depositStatus: 'SETTLED' });
    expect(projectorLoanOf('ondrej', 'borrowed')?.dispute?.actions).toEqual([]);
    expect(state.db.auditLog[0]).toMatchObject({ action: 'DISPUTE_DECIDED', actorId: 'klara' });
  });

  it('keeps the local administrator out of an escalated dispute', () => {
    escalateByAppeal();
    expect(asUser('martin', (server) => server.getDisputeDetail(PROJECTOR_DISPUTE)).canDecide).toBe(false);
    expect(errorCodeOf(() => decide({ expectedVersion: 3 }))).toBe('INVALID_STATE');
  });

  it('accepts only the first of two final decisions (two tabs)', () => {
    escalateByAppeal();
    decideGlobally();
    expect(errorCodeOf(() => decideGlobally())).toBe('STALE_VERSION');
    expect(errorCodeOf(() => decideGlobally({ expectedVersion: 4 }))).toBe('INVALID_STATE');
  });

  it('requires a justification and an amount within the deposit', () => {
    escalateByAppeal();
    expect(errorCodeOf(() => decideGlobally({ justification: ' ' }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => decideGlobally({ ownerAmount: 2500 }))).toBe('VALIDATION_FAILED');
  });
});
