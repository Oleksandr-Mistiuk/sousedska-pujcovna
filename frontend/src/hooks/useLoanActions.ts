import { useState } from 'react';
import { cancelHandover, cancelLoan, confirmHandover } from '../services/loanService.ts';
import type { HandoverConfirmationInput, Loan } from '../types/loan.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { loanToasts } from '../utils/loanMessages.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/** What the owner records at the handover; the loan version is added from the loan itself. */
export type HandoverDetails = Omit<HandoverConfirmationInput, 'expectedVersion'>;

/**
 * State-changing actions on a loan (cancel, UC5 handover).
 * Every request carries the loan version the user saw; after any outcome – including
 * 409 STALE_VERSION from a concurrent change – the caller reloads the data via `onChanged`.
 */
export function useLoanActions(onChanged: () => void) {
  const { refreshNavigationCounts } = useSession();
  const { showToast } = useToast();
  const [pendingLoanId, setPendingLoanId] = useState<string | null>(null);

  const run = async (loan: Loan, request: () => Promise<unknown>, successMessage: string): Promise<boolean> => {
    setPendingLoanId(loan.id);
    try {
      await request();
      showToast(successMessage, 'success');
      return true;
    } catch (error: unknown) {
      showToast(getErrorMessage(error), 'danger');
      return false;
    } finally {
      setPendingLoanId(null);
      onChanged();
      refreshNavigationCounts();
    }
  };

  return {
    pendingLoanId,
    cancel: (loan: Loan) =>
      run(
        loan,
        () => cancelLoan(loan.id, { expectedVersion: loan.version }),
        loan.status === 'PENDING' ? loanToasts.requestCancelled : loanToasts.loanCancelled,
      ),
    confirmHandover: (loan: Loan, details: HandoverDetails) =>
      run(
        loan,
        () => confirmHandover(loan.id, { ...details, expectedVersion: loan.version }),
        loanToasts.handoverConfirmed,
      ),
    cancelHandover: (loan: Loan) =>
      run(loan, () => cancelHandover(loan.id, { expectedVersion: loan.version }), loanToasts.handoverCancelled),
  };
}

export type LoanActionsController = ReturnType<typeof useLoanActions>;
