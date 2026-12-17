import {
  acceptClaim,
  appealDecision,
  reportProblem,
  submitToArbitration,
} from '../services/disputeService.ts';
import {
  approveExtension,
  cancelHandover,
  cancelLoan,
  confirmHandover,
  confirmReturn,
  rejectExtension,
  requestExtension,
} from '../services/loanService.ts';
import { submitReview } from '../services/reviewService.ts';
import type { Dispute, ProblemReportInput } from '../types/dispute.ts';
import type { HandoverConfirmationInput, Loan, ReturnConfirmationInput } from '../types/loan.ts';
import type { ReviewInput } from '../types/review.ts';
import { disputeToasts } from '../utils/disputeMessages.ts';
import { loanToasts } from '../utils/loanMessages.ts';
import { useActionRunner } from './useActionRunner.ts';

/** What the owner records at the handover; the loan version is added from the loan itself. */
export type HandoverDetails = Omit<HandoverConfirmationInput, 'expectedVersion'>;
export type ReturnDetails = Omit<ReturnConfirmationInput, 'expectedVersion'>;
export type ProblemDetails = Omit<ProblemReportInput, 'expectedVersion'>;

/**
 * State-changing actions on a loan and its dispute (UC5–UC9).
 * Every request carries the version the user saw; after any outcome – including
 * 409 STALE_VERSION from a concurrent change – the caller reloads the data via `onChanged`.
 * Actions on a card report failures as a toast; actions inside a modal dialog return the message,
 * because a toast would be hidden behind the dialog's backdrop.
 */
export function useLoanActions(onChanged: () => void) {
  const { pendingId: pendingLoanId, run, reportFailure } = useActionRunner(onChanged);

  const version = (loan: Loan) => ({ expectedVersion: loan.version });
  const disputeVersion = (dispute: Dispute) => ({ expectedVersion: dispute.version });

  return {
    pendingLoanId,
    cancel: async (loan: Loan) => {
      const message = loan.status === 'PENDING' ? loanToasts.requestCancelled : loanToasts.loanCancelled;
      reportFailure(await run(loan.id, () => cancelLoan(loan.id, version(loan)), message));
    },
    confirmHandover: (loan: Loan, details: HandoverDetails) =>
      run(loan.id, () => confirmHandover(loan.id, { ...details, ...version(loan) }), loanToasts.handoverConfirmed),
    cancelHandover: (loan: Loan) =>
      run(loan.id, () => cancelHandover(loan.id, version(loan)), loanToasts.handoverCancelled),

    requestExtension: (loan: Loan, to: string, reason: string) =>
      run(loan.id, () => requestExtension(loan.id, { ...version(loan), to, reason }), loanToasts.extensionRequested),
    decideExtension: async (loan: Loan, isApproved: boolean) => {
      const request = isApproved ? approveExtension : rejectExtension;
      const message = isApproved ? loanToasts.extensionApproved : loanToasts.extensionRejected;
      reportFailure(await run(loan.id, () => request(loan.id, version(loan)), message));
    },

    confirmReturn: (loan: Loan, details: ReturnDetails) =>
      run(loan.id, () => confirmReturn(loan.id, { ...details, ...version(loan) }), loanToasts.returnConfirmed),
    reportProblem: (loan: Loan, details: ProblemDetails) =>
      run(loan.id, () => reportProblem(loan.id, { ...details, ...version(loan) }), loanToasts.problemReported),
    submitReview: (loan: Loan, input: ReviewInput) =>
      run(loan.id, () => submitReview(loan.id, input), (result) =>
        result.isPublished ? loanToasts.reviewPublished : loanToasts.reviewHidden,
      ),

    acceptClaim: async (dispute: Dispute) => {
      reportFailure(await run(dispute.loanId, () => acceptClaim(dispute.id, disputeVersion(dispute)), loanToasts.claimAccepted));
    },
    submitToArbitration: (dispute: Dispute, statement: string) =>
      run(
        dispute.loanId,
        () => submitToArbitration(dispute.id, { ...disputeVersion(dispute), statement }),
        (summary) => (summary.arbiterName === null ? disputeToasts.escalated : disputeToasts.assigned(summary.arbiterName)),
      ),
    appeal: (dispute: Dispute, reason: string, photoUrl: string | null) =>
      run(
        dispute.loanId,
        () => appealDecision(dispute.id, { ...disputeVersion(dispute), reason, photoUrl }),
        loanToasts.appealSent,
      ),
  };
}

export type LoanActionsController = ReturnType<typeof useLoanActions>;
