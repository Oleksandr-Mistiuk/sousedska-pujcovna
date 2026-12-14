import { useState } from 'react';
import { cancelHandover, cancelLoan, confirmHandover } from '../services/loanService.ts';
import type { HandoverConfirmationInput, Loan } from '../types/loan.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { loanToasts } from '../utils/loanMessages.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/** What the owner records at the handover; the loan version is added from the loan itself. */
export type HandoverDetails = Omit<HandoverConfirmationInput, 'expectedVersion'>;

/** Outcome of an action started from a dialog, which shows a failure inline. */
export type ActionResult = { ok: true } | { ok: false; message: string };

/**
 * State-changing actions on a loan (cancel, UC5 handover).
 * Every request carries the loan version the user saw; after any outcome – including
 * 409 STALE_VERSION from a concurrent change – the caller reloads the data via `onChanged`.
 * Actions on a card report failures as a toast; actions inside a modal dialog return the message,
 * because a toast would be hidden behind the dialog's backdrop.
 */
export function useLoanActions(onChanged: () => void) {
  const { refreshNavigationCounts } = useSession();
  const { showToast } = useToast();
  const [pendingLoanId, setPendingLoanId] = useState<string | null>(null);

  const run = async (loan: Loan, request: () => Promise<unknown>, successMessage: string): Promise<ActionResult> => {
    setPendingLoanId(loan.id);
    try {
      await request();
      showToast(successMessage, 'success');
      return { ok: true };
    } catch (error: unknown) {
      return { ok: false, message: getErrorMessage(error) };
    } finally {
      setPendingLoanId(null);
      onChanged();
      refreshNavigationCounts();
    }
  };

  const reportFailure = (result: ActionResult) => {
    if (!result.ok) showToast(result.message, 'danger');
  };

  return {
    pendingLoanId,
    cancel: async (loan: Loan) => {
      const message = loan.status === 'PENDING' ? loanToasts.requestCancelled : loanToasts.loanCancelled;
      reportFailure(await run(loan, () => cancelLoan(loan.id, { expectedVersion: loan.version }), message));
    },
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
