import type { LoanOverview } from '../../types/loan.ts';

/* Dialogs opened from a loan card or a conversation. Lives outside the components because of Fast Refresh. */

export type LoanDialogKind = 'handover' | 'extension' | 'return' | 'problem' | 'rating' | 'arbitration' | 'appeal';

export interface OpenLoanDialog {
  kind: LoanDialogKind;
  loanId: string;
}

/** Whether the server still allows what the dialog is for (the loan may have changed meanwhile). */
export function isDialogAvailable(kind: LoanDialogKind, { actions, dispute }: LoanOverview): boolean {
  switch (kind) {
    case 'handover':
      return actions.includes('CONFIRM_HANDOVER');
    case 'extension':
      return actions.includes('REQUEST_EXTENSION');
    case 'return':
      return actions.includes('CONFIRM_RETURN');
    case 'problem':
      return actions.includes('REPORT_PROBLEM');
    case 'rating':
      return actions.includes('RATE');
    case 'arbitration':
      return dispute?.actions.includes('SUBMIT_TO_ARBITRATION') ?? false;
    case 'appeal':
      return dispute?.actions.includes('APPEAL') ?? false;
  }
}

/** What a loan card can ask its page to do. */
export interface LoanCardHandlers {
  onCancel: () => void;
  onOpenDialog: (kind: LoanDialogKind) => void;
  onDecideExtension: (isApproved: boolean) => void;
  onAcceptClaim: () => void;
}
