import type { Dispute, DisputeDecisionInput, DisputeDetail, DisputeListEntry, DisputeStatus } from '../../../types/dispute.ts';
import type { User } from '../../../types/user.ts';
import { isValidAward, MAX_DISPUTE_TEXT_LENGTH } from '../../../utils/disputePolicy.ts';
import {
  assertVersion,
  currentUser,
  findUser,
  requireGlobalAdmin,
  requireLocalAdmin,
  toSummary,
} from './access.ts';
import { messagesOfLoan } from './conversationLog.ts';
import { closeDispute, findDispute, isParty, nameOf } from './disputes.ts';
import { requireText } from './inputValidation.ts';
import { conflict, forbidden, invalidInput, notFound } from './serverErrors.ts';
import { nowIso, state } from './serverState.ts';

/*
 * UC10 – a local administrator arbitrates disputes of their building.
 * UC17 – the global administrator takes the final decision about escalated disputes; it cannot be appealed.
 */

/** Disputes waiting for a decision come first, then the newest. */
const STATUS_ORDER: Record<DisputeStatus, number> = {
  IN_REVIEW_LOCAL: 0,
  ESCALATED_GLOBAL: 1,
  OPEN: 2,
  RESOLVED: 3,
  DISMISSED: 3,
};

function byUrgency(a: Dispute, b: Dispute): number {
  return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.createdAt.localeCompare(a.createdAt);
}

/** The status a dispute must be in for the user's level of arbitration. */
function decidableStatusFor(user: User): DisputeStatus {
  return user.role === 'GLOBAL_ADMIN' ? 'ESCALATED_GLOBAL' : 'IN_REVIEW_LOCAL';
}

function canDecide(dispute: Dispute, user: User): boolean {
  if (user.role === 'GLOBAL_ADMIN') return dispute.status === 'ESCALATED_GLOBAL';
  return user.role === 'LOCAL_ADMIN' && dispute.status === 'IN_REVIEW_LOCAL' && dispute.arbiterId === user.id;
}

function findLoanAndItem(dispute: Dispute) {
  const loan = state.db.loans.find((candidate) => candidate.id === dispute.loanId);
  const item = state.db.items.find((candidate) => candidate.id === loan?.itemId);
  if (!loan || !item) throw notFound();
  return { loan, item };
}

function toListEntry(dispute: Dispute, user: User): DisputeListEntry {
  return {
    dispute,
    itemTitle: findLoanAndItem(dispute).item.title,
    owner: toSummary(findUser(dispute.ownerId)),
    borrower: toSummary(findUser(dispute.borrowerId)),
    isConflictOfInterest: isParty(dispute, user.id),
    canDecide: canDecide(dispute, user),
  };
}

/**
 * Who may see the case file: a local administrator of the building who is not a party,
 * or the global administrator once the dispute was escalated.
 */
function findArbitrableDispute(disputeId: string): { dispute: Dispute; user: User } {
  const user = currentUser();
  if (user.role === 'GLOBAL_ADMIN') {
    const dispute = findDispute(disputeId);
    if (dispute.escalation === null) throw notFound();
    return { dispute, user };
  }
  const admin = requireLocalAdmin();
  const dispute = findDispute(disputeId);
  if (dispute.buildingId !== admin.buildingId) throw notFound();
  if (isParty(dispute, admin.id)) throw forbidden('A party cannot arbitrate the dispute', 'CONFLICT_OF_INTEREST');
  return { dispute, user: admin };
}

export const arbitrationApi = {
  /** All disputes of the administrator's building; those they take part in are flagged. */
  listBuildingDisputes(): DisputeListEntry[] {
    const admin = requireLocalAdmin();
    return state.db.disputes
      .filter((dispute) => dispute.buildingId === admin.buildingId)
      .sort(byUrgency)
      .map((dispute) => toListEntry(dispute, admin));
  },

  /** Central queue of the global administrator: every dispute that left its building. */
  listEscalatedDisputes(): DisputeListEntry[] {
    const admin = requireGlobalAdmin();
    return state.db.disputes
      .filter((dispute) => dispute.escalation !== null)
      .sort(byUrgency)
      .map((dispute) => toListEntry(dispute, admin));
  },

  getDisputeDetail(disputeId: string): DisputeDetail {
    const { dispute, user } = findArbitrableDispute(disputeId);
    const { loan, item } = findLoanAndItem(dispute);
    return {
      dispute,
      loan,
      item,
      owner: toSummary(findUser(dispute.ownerId)),
      borrower: toSummary(findUser(dispute.borrowerId)),
      arbiterName: nameOf(dispute.arbiterId),
      decidedByName: nameOf(dispute.resolution?.decidedById ?? null),
      messages: messagesOfLoan(loan.id),
      canDecide: canDecide(dispute, user),
    };
  },

  /**
   * The assigned local arbiter, or the global administrator for an escalated dispute, splits the deposit.
   * The version check makes a second decision (another tab, a stale page) fail instead of overwriting the first.
   */
  decideDispute(disputeId: string, input: DisputeDecisionInput): DisputeDetail {
    const { dispute, user } = findArbitrableDispute(disputeId);
    assertVersion(dispute, input.expectedVersion);
    if (dispute.status !== decidableStatusFor(user)) throw conflict('INVALID_STATE', 'The dispute is not waiting for you');
    if (!canDecide(dispute, user)) throw forbidden('Only the assigned arbiter can decide');
    if (!isValidAward(input.ownerAmount, dispute.deposit)) throw invalidInput('The amount must be within the deposit');
    const justification = requireText(input.justification, MAX_DISPUTE_TEXT_LENGTH, true);

    closeDispute(
      dispute,
      {
        ownerAmount: input.ownerAmount,
        borrowerAmount: dispute.deposit - input.ownerAmount,
        justification,
        level: user.role === 'GLOBAL_ADMIN' ? 'GLOBAL' : 'LOCAL',
        decidedById: user.id,
        decidedAt: nowIso(),
      },
      user.id,
    );
    return arbitrationApi.getDisputeDetail(disputeId);
  },
};
