import type { Item } from '../../../types/item.ts';
import type {
  ExtensionRequest,
  Loan,
  LoanRequest,
  LoanRequestsOverview,
  LoanVersionInput,
  ResolvedLoanRequest,
} from '../../../types/loan.ts';
import { countDays, dateOfTimestamp, todayIso } from '../../../utils/date.ts';
import {
  assertVersion,
  findParticipantLoan,
  findUser,
  findVisibleItem,
  requireResident,
  requireSide,
  toSummary,
  touchRecord,
} from './access.ts';
import { findConflicts, pendingExtensionDays } from './availability.ts';
import { recordSystemEvent } from './conversationLog.ts';
import { conflict } from './serverErrors.ts';
import { nowIso, state } from './serverState.ts';

/* UC3 – the owner approves or rejects loan requests. */

function ownedLoansWhere(predicate: (loan: Loan) => boolean): { loan: Loan; item: Item }[] {
  const resident = requireResident();
  return state.db.loans
    .filter(predicate)
    .map((loan) => ({ loan, item: findVisibleItem(loan.itemId) }))
    .filter(({ item }) => item.ownerId === resident.id);
}

/** Common preconditions of a decision: owner, current version, still pending. */
function findPendingRequest(loanId: string, input: LoanVersionInput): { loan: Loan; item: Item } {
  const participant = findParticipantLoan(loanId);
  requireSide(participant, 'OWNER');
  assertVersion(participant.loan, input.expectedVersion);
  if (participant.loan.status !== 'PENDING') throw conflict('INVALID_STATE', 'Request is no longer pending');
  return participant;
}

export const loanRequestApi = {
  getLoanRequestsOverview(): LoanRequestsOverview {
    const today = todayIso();

    const pending: LoanRequest[] = ownedLoansWhere((loan) => loan.status === 'PENDING')
      .sort((a, b) => a.loan.from.localeCompare(b.loan.from))
      .map(({ loan, item }) => ({
        loan,
        item,
        borrower: toSummary(findUser(loan.borrowerId)),
        conflicts: findConflicts({ loanId: loan.id, from: loan.from, to: loan.to }, item),
      }));

    const extensions: ExtensionRequest[] = ownedLoansWhere((loan) => loan.extension?.status === 'PENDING').flatMap(
      ({ loan, item }) => {
        const extraDays = pendingExtensionDays(loan);
        if (!extraDays || !loan.extension) return [];
        return [
          {
            loan,
            item,
            borrower: toSummary(findUser(loan.borrowerId)),
            extension: loan.extension,
            newTotalFee: countDays({ from: loan.from, to: loan.extension.to }) * item.dailyFee,
            conflicts: findConflicts({ loanId: loan.id, ...extraDays }, item),
          },
        ];
      },
    );

    const resolvedToday: ResolvedLoanRequest[] = ownedLoansWhere(
      (loan) =>
        loan.decidedAt !== null &&
        dateOfTimestamp(loan.decidedAt) === today &&
        (loan.status === 'APPROVED' || loan.status === 'REJECTED'),
    )
      .map(({ loan, item }) => ({
        loanId: loan.id,
        itemTitle: item.title,
        borrowerName: findUser(loan.borrowerId).fullName,
        decision: loan.status === 'APPROVED' ? ('APPROVED' as const) : ('REJECTED' as const),
        decidedAt: loan.decidedAt ?? '',
      }))
      .sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));

    return { pending, extensions, resolvedToday };
  },

  /** Conflicts are evaluated inside the same request as the write – no read-then-write gap. */
  approveLoanRequest(loanId: string, input: LoanVersionInput): Loan {
    const { loan, item } = findPendingRequest(loanId, input);
    if (findConflicts({ loanId: loan.id, from: loan.from, to: loan.to }, item).some((found) => found.isBlocking)) {
      throw conflict('LOAN_CONFLICT', 'Request conflicts with another reservation');
    }
    touchRecord(loan, { status: 'APPROVED', decidedAt: nowIso() });
    recordSystemEvent(loan.id, { type: 'REQUEST_APPROVED' });
    return loan;
  },

  rejectLoanRequest(loanId: string, input: LoanVersionInput): Loan {
    const { loan } = findPendingRequest(loanId, input);
    touchRecord(loan, { status: 'REJECTED', depositStatus: 'VOIDED', decidedAt: nowIso() });
    recordSystemEvent(loan.id, { type: 'REQUEST_REJECTED' });
    return loan;
  },
};
