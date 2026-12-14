import type { Item } from '../../../types/item.ts';
import type { Loan, LoanAction, LoanOverview, LoanSide, LoanStatus } from '../../../types/loan.ts';
import { todayIso } from '../../../utils/date.ts';
import { findUser, toSummary, type ParticipantLoan } from './access.ts';
import { agreedHandoverOf } from './conversationLog.ts';
import { disputeOfLoan, toDisputeSummary } from './disputes.ts';
import { reviewStateOf } from './reviews.ts';
import { conflict } from './serverErrors.ts';

/** Loan states in which the parties can still talk about the loan. */
const CONVERSATION_OPEN_STATUSES: readonly LoanStatus[] = [
  'PENDING',
  'APPROVED',
  'ACTIVE',
  'OVERDUE',
  'RETURNED',
  'DISPUTE',
  'RESOLVED',
];

/** Loan states in which a handover (pickup or return) is still ahead. */
const HANDOVER_PLANNING_STATUSES: readonly LoanStatus[] = ['APPROVED', 'ACTIVE', 'OVERDUE'];

/** Loan states in which the borrower holds the item. */
export function isRunning(loan: Loan): boolean {
  return loan.status === 'ACTIVE' || loan.status === 'OVERDUE';
}

/** The user acting on the loan from the given side. */
export function participantUserId({ loan, item, side }: ParticipantLoan): string {
  return side === 'BORROWER' ? loan.borrowerId : item.ownerId;
}

/**
 * State machine of the loan from the point of view of one participant.
 * The UI shows exactly these actions; the endpoints re-check the same rules.
 */
export function availableLoanActions(participant: ParticipantLoan): LoanAction[] {
  const { loan, side } = participant;
  const isBorrower = side === 'BORROWER';
  const hasPendingExtension = loan.extension?.status === 'PENDING';
  const actions: LoanAction[] = [];

  if (isBorrower && (loan.status === 'PENDING' || loan.status === 'APPROVED')) actions.push('CANCEL');
  if (!isBorrower && loan.status === 'PENDING') actions.push('REVIEW_REQUEST');
  if (!isBorrower && loan.status === 'APPROVED') actions.push('CONFIRM_HANDOVER');
  // An overdue item has to come back; it can no longer be extended by the borrower.
  if (isBorrower && loan.status === 'ACTIVE' && !hasPendingExtension) actions.push('REQUEST_EXTENSION');
  if (!isBorrower && isRunning(loan)) {
    if (hasPendingExtension) actions.push('DECIDE_EXTENSION');
    actions.push('CONFIRM_RETURN');
    // Without a deposit there is nothing to claim.
    if (loan.deposit > 0) actions.push('REPORT_PROBLEM');
  }
  if (HANDOVER_PLANNING_STATUSES.includes(loan.status)) actions.push('PROPOSE_HANDOVER');
  if (CONVERSATION_OPEN_STATUSES.includes(loan.status)) actions.push('SEND_MESSAGE');

  const review = reviewStateOf(loan, participantUserId(participant), todayIso());
  if (review?.isOpen && review.myReview === null) actions.push('RATE');
  return actions;
}

/** Refuses an action the state machine does not allow right now. */
export function requireLoanAction(participant: ParticipantLoan, action: LoanAction): void {
  if (availableLoanActions(participant).includes(action)) return;
  if (action === 'SEND_MESSAGE') throw conflict('CONVERSATION_CLOSED', 'The conversation of this loan is closed');
  throw conflict('INVALID_STATE', `Action ${action} is not allowed in state ${participant.loan.status}`);
}

export function toLoanOverview(loan: Loan, item: Item, side: LoanSide): LoanOverview {
  const participant: ParticipantLoan = { loan, item, side };
  const userId = participantUserId(participant);
  const counterpartId = side === 'BORROWER' ? item.ownerId : loan.borrowerId;
  const dispute = disputeOfLoan(loan.id);
  return {
    loan,
    item,
    side,
    counterpart: toSummary(findUser(counterpartId)),
    agreedHandover: agreedHandoverOf(loan),
    review: reviewStateOf(loan, userId, todayIso()),
    dispute: dispute ? toDisputeSummary(dispute, userId) : null,
    actions: availableLoanActions(participant),
  };
}
