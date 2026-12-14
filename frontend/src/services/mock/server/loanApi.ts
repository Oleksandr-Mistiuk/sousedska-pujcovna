import type {
  HandoverConfirmationInput,
  Loan,
  LoanOverview,
  LoanStatus,
  LoanVersionInput,
  MyLoans,
  ReturnConfirmationInput,
} from '../../../types/loan.ts';
import { todayIso } from '../../../utils/date.ts';
import { MAX_PHOTO_CAPTION_LENGTH } from '../../../utils/uploadPolicy.ts';
import {
  assertVersion,
  findParticipantLoan,
  ownedItemIds,
  requireResident,
  requireSide,
  touchRecord,
  type ParticipantLoan,
} from './access.ts';
import { runningLoan } from './availability.ts';
import { newMessageMeta, recordSystemEvent, storeMessage } from './conversationLog.ts';
import { requireImageDataUrl, requireText } from './inputValidation.ts';
import { recordReturn } from './loanReturn.ts';
import { requireLoanAction, toLoanOverview } from './loanViews.ts';
import { conflict, invalidInput } from './serverErrors.ts';
import { nowIso, state } from './serverState.ts';

/* UC5 – handover of an approved loan, UC7 – its return, and the overview of the user's own loans. */

/** Loans that need attention come first (as in the prototype). */
const STATUS_ORDER: Partial<Record<LoanStatus, number>> = {
  OVERDUE: 0,
  DISPUTE: 1,
  ACTIVE: 2,
  APPROVED: 3,
  PENDING: 4,
  RETURNED: 5,
};
const LAST_IN_ORDER = 9;

function byUrgency(a: LoanOverview, b: LoanOverview): number {
  const rank = (overview: LoanOverview) => STATUS_ORDER[overview.loan.status] ?? LAST_IN_ORDER;
  return rank(a) - rank(b) || b.loan.from.localeCompare(a.loan.from);
}

/** Owner-side preconditions of the handover step: current version and still approved. */
function findApprovedLoanOfOwner(loanId: string, input: LoanVersionInput): ParticipantLoan {
  const participant = findParticipantLoan(loanId);
  requireSide(participant, 'OWNER');
  assertVersion(participant.loan, input.expectedVersion);
  if (participant.loan.status !== 'APPROVED') throw conflict('INVALID_STATE', 'Loan is not waiting for a handover');
  return participant;
}

export const loanApi = {
  getMyLoans(): MyLoans {
    const resident = requireResident();
    const ownItems = ownedItemIds(resident.id);
    const overviews = state.db.loans
      .filter((loan) => loan.borrowerId === resident.id || ownItems.has(loan.itemId))
      .map((loan) => {
        const { item, side } = findParticipantLoan(loan.id);
        return toLoanOverview(loan, item, side);
      });
    return {
      borrowed: overviews.filter((overview) => overview.side === 'BORROWER').sort(byUrgency),
      lent: overviews.filter((overview) => overview.side === 'OWNER').sort(byUrgency),
    };
  },

  /** The borrower withdraws a pending request or cancels an approved loan; the dates are released. */
  cancelLoan(loanId: string, input: LoanVersionInput): Loan {
    const participant = findParticipantLoan(loanId);
    requireSide(participant, 'BORROWER');
    const { loan } = participant;
    assertVersion(loan, input.expectedVersion);
    if (loan.status !== 'PENDING' && loan.status !== 'APPROVED') {
      throw conflict('INVALID_STATE', 'Only a pending or approved loan can be cancelled');
    }
    touchRecord(loan, { status: 'CANCELLED', depositStatus: 'VOIDED' });
    recordSystemEvent(loan.id, { type: 'CANCELLED_BY_BORROWER' });
    return loan;
  },

  /**
   * UC5 – the owner confirms that the item and the deposit changed hands; the loan becomes ACTIVE.
   * Refused while the previous borrower still holds the item, so one item is never lent twice.
   */
  confirmHandover(loanId: string, input: HandoverConfirmationInput): Loan {
    const { loan, item } = findApprovedLoanOfOwner(loanId, input);
    const today = todayIso();
    if (loan.to < today) throw conflict('INVALID_STATE', 'The loan period has already passed');
    if (runningLoan(item, loan.id)) throw conflict('ITEM_STILL_LENT', 'Item has not been returned yet');
    if (!input.conditionChecked) throw invalidInput('The condition of the item must be checked');
    if (loan.deposit > 0 && !input.depositReceived) throw invalidInput('The deposit must be received');

    const defectNote = requireText(input.defectDescription, MAX_PHOTO_CAPTION_LENGTH, false);
    const defectPhotoUrl = input.defectPhotoUrl === null ? null : requireImageDataUrl(input.defectPhotoUrl);

    touchRecord(loan, {
      status: 'ACTIVE',
      depositStatus: loan.deposit > 0 ? 'HELD' : 'NOT_REQUIRED',
      handedOverAt: nowIso(),
    });
    if (defectPhotoUrl !== null) {
      storeMessage({
        kind: 'PHOTO',
        ...newMessageMeta(loan.id),
        authorId: item.ownerId,
        imageUrl: defectPhotoUrl,
        caption: defectNote,
        purpose: 'HANDOVER_CONDITION',
      });
    }
    recordSystemEvent(loan.id, { type: 'HANDOVER_CONFIRMED', deposit: loan.deposit, defectNote });
    return loan;
  },

  /** The handover did not happen – the loan is cancelled without any financial claims. */
  cancelHandover(loanId: string, input: LoanVersionInput): Loan {
    const { loan } = findApprovedLoanOfOwner(loanId, input);
    touchRecord(loan, { status: 'CANCELLED', depositStatus: 'VOIDED' });
    recordSystemEvent(loan.id, { type: 'HANDOVER_CANCELLED' });
    return loan;
  },

  /**
   * UC7 – the owner got the item back in order and returned the whole deposit; the loan ends.
   * A problem found at the return goes through `reportProblem` instead (UC9).
   */
  confirmReturn(loanId: string, input: ReturnConfirmationInput): Loan {
    const participant = findParticipantLoan(loanId);
    requireSide(participant, 'OWNER');
    const { loan } = participant;
    assertVersion(loan, input.expectedVersion);
    requireLoanAction(participant, 'CONFIRM_RETURN');
    if (!input.conditionConfirmed) throw invalidInput('The condition of the item must be confirmed');
    if (loan.deposit > 0 && !input.depositReturned) throw invalidInput('The deposit must be returned');

    const { returnedAt, daysLate } = recordReturn(loan);
    touchRecord(loan, {
      status: 'RETURNED',
      depositStatus: loan.deposit > 0 ? 'RETURNED' : 'NOT_REQUIRED',
      returnedAt,
    });
    recordSystemEvent(loan.id, { type: 'ITEM_RETURNED', deposit: loan.deposit, daysLate });
    return loan;
  },
};
