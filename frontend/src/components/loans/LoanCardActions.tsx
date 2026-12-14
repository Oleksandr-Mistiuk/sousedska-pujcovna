import { Link } from 'react-router';
import type { LoanOverview } from '../../types/loan.ts';
import { formatCzk } from '../../utils/format.ts';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import type { LoanCardHandlers } from './loanDialogs.ts';

interface LoanCardActionsProps {
  overview: LoanOverview;
  isProcessing: boolean;
  handlers: LoanCardHandlers;
}

/** Buttons of a loan card – exactly the actions the server allows right now. */
export function LoanCardActions({ overview, isProcessing, handlers }: LoanCardActionsProps) {
  const { loan, side, actions, dispute } = overview;
  const disputeActions = dispute?.actions ?? [];
  const isBorrowerArranging = side === 'BORROWER' && loan.status === 'APPROVED';
  const button = (label: string, onClick: () => void, variant: 'primary' | 'secondary' | 'success' | 'danger' = 'primary') => (
    <Button key={label} variant={variant} size="sm" disabled={isProcessing} onClick={onClick}>
      {label}
    </Button>
  );
  const open = (kind: Parameters<LoanCardHandlers['onOpenDialog']>[0]) => () => {
    handlers.onOpenDialog(kind);
  };

  return (
    <div className="col-span-full flex flex-wrap gap-2 sm:col-span-1 sm:flex-col sm:items-stretch">
      {actions.includes('CONFIRM_HANDOVER') && button('Potvrdit předání', open('handover'))}
      {actions.includes('REVIEW_REQUEST') && (
        <Link to="/requests" className={buttonClassNames('primary', 'sm')}>
          Posoudit žádost
        </Link>
      )}
      {actions.includes('DECIDE_EXTENSION') && [
        button('Schválit prodloužení', () => {
          handlers.onDecideExtension(true);
        }, 'success'),
        button('Zamítnout prodloužení', () => {
          handlers.onDecideExtension(false);
        }, 'danger'),
      ]}
      {actions.includes('CONFIRM_RETURN') && button('Potvrdit vrácení', open('return'))}
      {actions.includes('REQUEST_EXTENSION') && button('Požádat o prodloužení', open('extension'))}
      {actions.includes('RATE') && button('Ohodnotit', open('rating'))}
      {dispute &&
        disputeActions.includes('ACCEPT_CLAIM') &&
        button(`Souhlasit se srážkou ${formatCzk(dispute.dispute.claimAmount)}`, handlers.onAcceptClaim, 'success')}
      {disputeActions.includes('SUBMIT_TO_ARBITRATION') && button('Předat správci k arbitráži', open('arbitration'), 'secondary')}
      {disputeActions.includes('APPEAL') && button('Podat odvolání', open('appeal'), 'secondary')}

      <Link
        to={`/messages/${loan.id}`}
        className={buttonClassNames(isBorrowerArranging ? 'primary' : 'secondary', 'sm')}
      >
        {isBorrowerArranging ? 'Domluvit předání' : 'Otevřít chat'}
      </Link>
      {actions.includes('REPORT_PROBLEM') && button('Nahlásit problém', open('problem'), 'danger')}
      {actions.includes('CANCEL') &&
        button(loan.status === 'PENDING' ? 'Zrušit žádost' : 'Stornovat', handlers.onCancel, 'danger')}
    </div>
  );
}
