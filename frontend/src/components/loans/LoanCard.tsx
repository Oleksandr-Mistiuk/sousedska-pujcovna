import { Link } from 'react-router';
import type { LoanOverview } from '../../types/loan.ts';
import { countDays, daysUntil, formatDateRange, formatDateWithWeekday, todayIso } from '../../utils/date.ts';
import { formatCzk, formatDayCount } from '../../utils/format.ts';
import { DEPOSIT_STATUS_LABELS, describeReturnDeadline } from '../../utils/loanMessages.ts';
import { classNames } from '../../utils/classNames.ts';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { Card } from '../ui/Card.tsx';
import { Icon } from '../ui/Icon.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { LoanStatusBadge } from './LoanStatusBadge.tsx';

interface LoanCardProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onCancel: () => void;
  onConfirmHandover: () => void;
}

/** One loan in "Moje půjčky"; the buttons mirror the actions the server allows. */
export function LoanCard({ overview, isProcessing, onCancel, onConfirmHandover }: LoanCardProps) {
  const { loan, item, side, counterpart, agreedHandover, actions } = overview;
  const today = todayIso();
  const daysLeft = daysUntil(loan.to, today);
  const chatPath = `/messages/${loan.id}`;
  const isBorrowerArranging = side === 'BORROWER' && loan.status === 'APPROVED';

  return (
    <Card as="article" className="mb-3 grid items-start gap-4 grid-cols-[64px_minmax(0,1fr)] sm:grid-cols-[96px_minmax(0,1fr)_auto]">
      <ItemPicture
        illustration={item.illustration}
        imageUrl={item.imageUrl}
        tone={item.category.tone}
        className="aspect-square w-16 rounded-[10px] sm:w-24"
      />

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <strong>{item.title}</strong>
          <LoanStatusBadge status={loan.status} />
        </div>
        <p className="text-muted">
          {side === 'BORROWER' ? 'Půjčuje' : 'Pro'}: {counterpart.fullName} · byt {counterpart.flatNumber}
        </p>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <span>
            Termín <b className="font-semibold text-ink">{formatDateRange(loan)}</b>
          </span>
          <span>{formatDayCount(countDays(loan))}</span>
          <span>
            Poplatek <b className="font-semibold text-ink">{loan.totalFee > 0 ? formatCzk(loan.totalFee) : 'zdarma'}</b>
          </span>
          <span>
            Kauce <b className="font-semibold text-ink">{loan.deposit > 0 ? formatCzk(loan.deposit) : '–'}</b> ·{' '}
            {DEPOSIT_STATUS_LABELS[loan.depositStatus]}
          </span>
        </p>

        {loan.status === 'ACTIVE' && (
          <p
            className={classNames(
              'mt-2 flex items-center gap-1.5 text-sm font-semibold',
              daysLeft <= 1 ? 'text-warning-ink' : 'text-ink',
            )}
          >
            <Icon name="clock" size={16} />
            {describeReturnDeadline(loan.to, daysLeft)}
          </p>
        )}
        {agreedHandover && (
          <p className="mt-2 text-sm">
            {loan.status === 'APPROVED' ? 'Domluvené předání' : 'Domluvené vrácení'}: <b>{formatDateWithWeekday(agreedHandover.date)}</b> v <b>{agreedHandover.time}</b> ·{' '}
            {agreedHandover.place}
          </p>
        )}
      </div>

      <div className="col-span-full flex flex-wrap gap-2 sm:col-span-1 sm:flex-col sm:items-stretch">
        {actions.includes('CONFIRM_HANDOVER') && (
          <Button size="sm" disabled={isProcessing} onClick={onConfirmHandover}>
            Potvrdit předání
          </Button>
        )}
        {actions.includes('REVIEW_REQUEST') && (
          <Link to="/requests" className={buttonClassNames('primary', 'sm')}>
            Posoudit žádost
          </Link>
        )}
        <Link to={chatPath} className={buttonClassNames(isBorrowerArranging ? 'primary' : 'secondary', 'sm')}>
          {isBorrowerArranging ? 'Domluvit předání' : 'Otevřít chat'}
        </Link>
        {actions.includes('CANCEL') && (
          <Button variant="danger" size="sm" disabled={isProcessing} onClick={onCancel}>
            {loan.status === 'PENDING' ? 'Zrušit žádost' : 'Stornovat'}
          </Button>
        )}
      </div>
    </Card>
  );
}
