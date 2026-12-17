import type {
  ExtensionOption,
  ExtensionRequestInput,
  Loan,
  LoanVersionInput,
} from '../../../types/loan.ts';
import { countDays, todayIso } from '../../../utils/date.ts';
import { MAX_EXTENSION_REASON_LENGTH } from '../../../utils/extensionPolicy.ts';
import { assertVersion, findParticipantLoan, requireSide, touchRecord, type ParticipantLoan } from './access.ts';
import { extensionOptions, findConflicts, pendingExtensionDays } from './availability.ts';
import { recordSystemEvent } from './conversationLog.ts';
import { requireText } from './inputValidation.ts';
import { requireLoanAction } from './loanViews.ts';
import { conflict, invalidInput } from './serverErrors.ts';
import { nowIso } from './serverState.ts';

/* UC6 – the borrower asks to keep the item longer, the owner approves or rejects it. */

/** Owner-side preconditions of a decision: current version and a pending extension. */
function findPendingExtension(loanId: string, input: LoanVersionInput): ParticipantLoan {
  const participant = findParticipantLoan(loanId);
  requireSide(participant, 'OWNER');
  assertVersion(participant.loan, input.expectedVersion);
  requireLoanAction(participant, 'DECIDE_EXTENSION');
  return participant;
}

function decidedExtension(loan: Loan, status: 'APPROVED' | 'REJECTED'): Loan['extension'] {
  return loan.extension && { ...loan.extension, status, decidedAt: nowIso() };
}

export const extensionApi = {
  /** Candidate new return dates, each with the reason why it cannot be chosen (if any). */
  getExtensionOptions(loanId: string): ExtensionOption[] {
    const participant = findParticipantLoan(loanId);
    requireSide(participant, 'BORROWER');
    requireLoanAction(participant, 'REQUEST_EXTENSION');
    return extensionOptions(participant.loan, participant.item, todayIso());
  },

  /**
   * The extra days are checked in the same request as the write. The request does not reserve them:
   * like a loan request, it only becomes binding when the owner approves it.
   */
  requestExtension(loanId: string, input: ExtensionRequestInput): Loan {
    const participant = findParticipantLoan(loanId);
    requireSide(participant, 'BORROWER');
    const { loan, item } = participant;
    assertVersion(loan, input.expectedVersion);
    requireLoanAction(participant, 'REQUEST_EXTENSION');
    const reason = requireText(input.reason, MAX_EXTENSION_REASON_LENGTH, true);

    const option = extensionOptions(loan, item, todayIso()).find((candidate) => candidate.date === input.to);
    if (!option) throw invalidInput('The new return date is out of range');
    switch (option.blockedBy) {
      case null:
        break;
      case 'MAX_DURATION':
        throw invalidInput('The extended loan exceeds the maximum loan length', 'MAX_DURATION_EXCEEDED');
      case 'TEMPORARILY_LOCKED':
        throw conflict('DATES_TEMPORARILY_LOCKED', 'The extra days are locked by another user');
      default:
        throw conflict('DATES_UNAVAILABLE', 'The extra days are not available');
    }

    touchRecord(loan, {
      extension: { to: input.to, reason, status: 'PENDING', requestedAt: nowIso(), decidedAt: null },
    });
    recordSystemEvent(loan.id, { type: 'EXTENSION_REQUESTED', to: input.to, reason });
    return loan;
  },

  /**
   * Conflicts are evaluated again at approval: another request for the extra days may have
   * been approved since the extension was requested (concurrency with UC3).
   */
  approveExtension(loanId: string, input: LoanVersionInput): Loan {
    const { loan, item } = findPendingExtension(loanId, input);
    const extraDays = pendingExtensionDays(loan);
    if (!extraDays) throw conflict('INVALID_STATE', 'No pending extension');
    if (findConflicts({ loanId: loan.id, ...extraDays }, item).some((found) => found.isBlocking)) {
      throw conflict('LOAN_CONFLICT', 'The extra days conflict with another reservation');
    }
    const totalFee = countDays({ from: loan.from, to: extraDays.to }) * item.dailyFee;
    touchRecord(loan, {
      to: extraDays.to,
      totalFee,
      // An item that became overdue while the owner was deciding is back within its period.
      status: extraDays.to >= todayIso() ? 'ACTIVE' : loan.status,
      extension: decidedExtension(loan, 'APPROVED'),
    });
    recordSystemEvent(loan.id, { type: 'EXTENSION_APPROVED', to: extraDays.to, totalFee });
    return loan;
  },

  rejectExtension(loanId: string, input: LoanVersionInput): Loan {
    const { loan } = findPendingExtension(loanId, input);
    touchRecord(loan, { extension: decidedExtension(loan, 'REJECTED') });
    recordSystemEvent(loan.id, { type: 'EXTENSION_REJECTED' });
    return loan;
  },
};
