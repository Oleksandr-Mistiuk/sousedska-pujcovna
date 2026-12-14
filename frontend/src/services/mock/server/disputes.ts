import type {
  Dispute,
  DisputeAction,
  DisputeResolution,
  DisputeSummary,
  EscalationReason,
} from '../../../types/dispute.ts';
import type { User } from '../../../types/user.ts';
import { addHours, APPEAL_WINDOW_HOURS } from '../../../utils/disputePolicy.ts';
import { findParticipantLoan, findUser, touchRecord, type ParticipantLoan } from './access.ts';
import { recordAudit } from './auditLog.ts';
import { recordSystemEvent } from './conversationLog.ts';
import { notFound } from './serverErrors.ts';
import { nowIso, state } from './serverState.ts';

/* Shared rules of disputes (UC9, UC10): routing to an arbiter, escalation and closing. */

export function findDispute(disputeId: string): Dispute {
  const dispute = state.db.disputes.find((candidate) => candidate.id === disputeId);
  if (!dispute) throw notFound();
  return dispute;
}

/** The latest dispute about a loan, if any. */
export function disputeOfLoan(loanId: string): Dispute | undefined {
  return state.db.disputes.filter((dispute) => dispute.loanId === loanId).at(-1);
}

export function isParty(dispute: Dispute, userId: string): boolean {
  return dispute.ownerId === userId || dispute.borrowerId === userId;
}

/** A dispute is visible to its parties only through the loan they take part in (404 for others). */
export function findPartyDispute(disputeId: string): { dispute: Dispute; participant: ParticipantLoan } {
  const dispute = findDispute(disputeId);
  return { dispute, participant: findParticipantLoan(dispute.loanId) };
}

function findLoanOf(dispute: Dispute) {
  const loan = state.db.loans.find((candidate) => candidate.id === dispute.loanId);
  if (!loan) throw notFound();
  return loan;
}

function localAdminsOf(buildingId: string): User[] {
  return state.db.users.filter(
    (user) => user.role === 'LOCAL_ADMIN' && user.status === 'VERIFIED_RESIDENT' && user.buildingId === buildingId,
  );
}

function openCaseload(adminId: string): number {
  return state.db.disputes.filter((dispute) => dispute.status === 'IN_REVIEW_LOCAL' && dispute.arbiterId === adminId)
    .length;
}

/** Until when a local decision can be appealed; agreements and final decisions cannot. */
export function appealDeadlineOf(dispute: Dispute): string | null {
  const { resolution } = dispute;
  if (resolution?.level !== 'LOCAL' || dispute.appealedResolution !== null) return null;
  return addHours(resolution.decidedAt, APPEAL_WINDOW_HOURS);
}

export function disputeActionsFor(dispute: Dispute, userId: string): DisputeAction[] {
  const actions: DisputeAction[] = [];
  if (dispute.status === 'OPEN') {
    if (dispute.borrowerId === userId) actions.push('ACCEPT_CLAIM');
    actions.push('SUBMIT_TO_ARBITRATION');
  }
  const appealDeadline = appealDeadlineOf(dispute);
  if (appealDeadline !== null && nowIso() < appealDeadline) actions.push('APPEAL');
  return actions;
}

export function nameOf(userId: string | null): string | null {
  return userId === null ? null : findUser(userId).fullName;
}

export function toDisputeSummary(dispute: Dispute, userId: string): DisputeSummary {
  return {
    dispute,
    arbiterName: nameOf(dispute.arbiterId),
    decidedByName: nameOf(dispute.resolution?.decidedById ?? null),
    appealDeadline: appealDeadlineOf(dispute),
    actions: disputeActionsFor(dispute, userId),
  };
}

/**
 * Hands the dispute to an independent local administrator – never to a party of the dispute.
 * Without one (the only administrator is a party, or the building has none) it goes to the
 * global administrator straight away.
 */
export function routeToArbitration(dispute: Dispute, actorId: string): void {
  const admins = localAdminsOf(dispute.buildingId);
  const [arbiter] = admins
    .filter((admin) => !isParty(dispute, admin.id))
    .sort((a, b) => openCaseload(a.id) - openCaseload(b.id));

  if (!arbiter) {
    escalateDispute(dispute, admins.length > 0 ? 'CONFLICT_OF_INTEREST' : 'NO_LOCAL_ADMIN', '', actorId);
    return;
  }
  touchRecord(dispute, { status: 'IN_REVIEW_LOCAL', arbiterId: arbiter.id, assignedAt: nowIso() });
  recordSystemEvent(dispute.loanId, { type: 'DISPUTE_ASSIGNED', arbiterName: arbiter.fullName });
  recordAudit('DISPUTE_ASSIGNED', dispute, actorId);
}

/** Moves the dispute to the global administrator (UC17); an appeal reopens a closed one. */
export function escalateDispute(dispute: Dispute, reason: EscalationReason, note: string, actorId: string | null): void {
  const isAppeal = reason === 'APPEAL';
  touchRecord(dispute, {
    status: 'ESCALATED_GLOBAL',
    escalation: { reason, note, at: nowIso() },
    ...(isAppeal ? { appealedResolution: dispute.resolution, resolution: null } : {}),
  });
  if (isAppeal) {
    touchRecord(findLoanOf(dispute), { status: 'DISPUTE', depositStatus: 'DISPUTED' });
    recordSystemEvent(dispute.loanId, { type: 'DISPUTE_APPEALED' });
  } else {
    recordSystemEvent(dispute.loanId, { type: 'DISPUTE_ESCALATED', reason });
  }
  recordAudit(isAppeal ? 'DISPUTE_APPEALED' : 'DISPUTE_ESCALATED', dispute, actorId);
}

/** Closes the dispute with a split of the deposit; the parties settle the money between themselves. */
export function closeDispute(dispute: Dispute, resolution: DisputeResolution, actorId: string | null): void {
  touchRecord(dispute, { status: resolution.ownerAmount === 0 ? 'DISMISSED' : 'RESOLVED', resolution });
  touchRecord(findLoanOf(dispute), {
    status: 'RESOLVED',
    depositStatus: resolution.ownerAmount === 0 ? 'RETURNED' : 'SETTLED',
  });
  const { ownerAmount, borrowerAmount, level } = resolution;
  recordSystemEvent(
    dispute.loanId,
    level === 'AGREEMENT'
      ? { type: 'CLAIM_ACCEPTED', ownerAmount, borrowerAmount }
      : { type: 'DISPUTE_DECIDED', ownerAmount, borrowerAmount, level },
  );
  recordAudit(level === 'AGREEMENT' ? 'DISPUTE_SETTLED_BY_AGREEMENT' : 'DISPUTE_DECIDED', dispute, actorId);
}
