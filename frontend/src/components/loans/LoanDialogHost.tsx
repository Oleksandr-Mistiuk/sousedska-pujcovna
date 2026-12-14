import type { LoanActionsController } from '../../hooks/useLoanActions.ts';
import type { LoanOverview } from '../../types/loan.ts';
import { AppealDialog } from './AppealDialog.tsx';
import { ArbitrationDialog } from './ArbitrationDialog.tsx';
import { ExtensionDialog } from './ExtensionDialog.tsx';
import { HandoverDialog } from './HandoverDialog.tsx';
import { isDialogAvailable, type LoanDialogKind, type OpenLoanDialog } from './loanDialogs.ts';
import { RatingDialog } from './RatingDialog.tsx';
import { ReportProblemDialog } from './ReportProblemDialog.tsx';
import { ReturnDialog } from './ReturnDialog.tsx';

interface LoanDialogHostProps {
  dialog: OpenLoanDialog | null;
  /** Loans the dialog may belong to, as loaded from the server. */
  overviews: LoanOverview[];
  actions: LoanActionsController;
  onOpen: (dialog: OpenLoanDialog) => void;
  onClose: () => void;
}

/**
 * Renders the open dialog of a loan. A dialog the loan no longer allows (it changed meanwhile)
 * is not shown, so no stale form can be submitted.
 */
export function LoanDialogHost({ dialog, overviews, actions, onOpen, onClose }: LoanDialogHostProps) {
  const overview = overviews.find((candidate) => candidate.loan.id === dialog?.loanId);
  if (!dialog || !overview || !isDialogAvailable(dialog.kind, overview)) return null;

  const { loan, dispute } = overview;
  const isProcessing = actions.pendingLoanId === loan.id;
  const switchTo = (kind: LoanDialogKind) => {
    onOpen({ kind, loanId: loan.id });
  };
  const common = { overview, isProcessing, onClose };

  switch (dialog.kind) {
    case 'handover':
      return (
        <HandoverDialog
          {...common}
          onConfirm={(details) => actions.confirmHandover(loan, details)}
          onCancelLoan={() => actions.cancelHandover(loan)}
        />
      );
    case 'extension':
      return <ExtensionDialog {...common} onSubmit={(to, reason) => actions.requestExtension(loan, to, reason)} />;
    case 'return':
      return (
        <ReturnDialog
          {...common}
          onConfirm={(details) => actions.confirmReturn(loan, details)}
          onReturned={() => {
            // The owner rates right after the return, as in the prototype (UC7 → UC8).
            switchTo('rating');
          }}
          onReportProblem={() => {
            switchTo('problem');
          }}
        />
      );
    case 'problem':
      return <ReportProblemDialog {...common} onSubmit={(details) => actions.reportProblem(loan, details)} />;
    case 'rating':
      return <RatingDialog {...common} onSubmit={(input) => actions.submitReview(loan, input)} />;
    case 'arbitration':
      return dispute ? (
        <ArbitrationDialog {...common} onSubmit={(statement) => actions.submitToArbitration(dispute.dispute, statement)} />
      ) : null;
    case 'appeal':
      return dispute ? (
        <AppealDialog
          isProcessing={isProcessing}
          onClose={onClose}
          onSubmit={(reason, photoUrl) => actions.appeal(dispute.dispute, reason, photoUrl)}
        />
      ) : null;
  }
}
