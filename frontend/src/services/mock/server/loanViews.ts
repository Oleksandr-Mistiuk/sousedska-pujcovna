import type { Item } from '../../../types/item.ts';
import type { Loan, LoanAction, LoanOverview, LoanSide, LoanStatus } from '../../../types/loan.ts';
import { findUser, toSummary } from './access.ts';
import { agreedHandoverOf } from './conversationLog.ts';

/** Loan states in which the parties can still talk about the loan. */
const CONVERSATION_OPEN_STATUSES: readonly LoanStatus[] = [
  'PENDING',
  'APPROVED',
  'ACTIVE',
  'OVERDUE',
  'RETURNED',
  'DISPUTE',
];

/** Loan states in which a handover (pickup or return) is still ahead. */
const HANDOVER_PLANNING_STATUSES: readonly LoanStatus[] = ['APPROVED', 'ACTIVE', 'OVERDUE'];

/**
 * State machine of the loan from the point of view of one participant.
 * The UI shows exactly these actions; the endpoints re-check the same rules.
 */
export function availableLoanActions(loan: Loan, side: LoanSide): LoanAction[] {
  const actions: LoanAction[] = [];
  if (side === 'BORROWER' && (loan.status === 'PENDING' || loan.status === 'APPROVED')) actions.push('CANCEL');
  if (side === 'OWNER' && loan.status === 'PENDING') actions.push('REVIEW_REQUEST');
  if (side === 'OWNER' && loan.status === 'APPROVED') actions.push('CONFIRM_HANDOVER');
  if (HANDOVER_PLANNING_STATUSES.includes(loan.status)) actions.push('PROPOSE_HANDOVER');
  if (CONVERSATION_OPEN_STATUSES.includes(loan.status)) actions.push('SEND_MESSAGE');
  return actions;
}

export function toLoanOverview(loan: Loan, item: Item, side: LoanSide): LoanOverview {
  const counterpartId = side === 'BORROWER' ? item.ownerId : loan.borrowerId;
  return {
    loan,
    item,
    side,
    counterpart: toSummary(findUser(counterpartId)),
    agreedHandover: agreedHandoverOf(loan.id),
    actions: availableLoanActions(loan, side),
  };
}
