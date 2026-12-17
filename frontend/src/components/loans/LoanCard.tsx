import type { LoanOverview } from '../../types/loan.ts';
import { countDays, formatDateRange, formatDateWithWeekday } from '../../utils/date.ts';
import { formatCzk, formatDayCount } from '../../utils/format.ts';
import { DEPOSIT_STATUS_LABELS } from '../../utils/loanMessages.ts';
import { Card } from '../ui/Card.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { DisputeNotice } from './DisputeNotice.tsx';
import { ExtensionNotice } from './ExtensionNotice.tsx';
import { LoanCardActions } from './LoanCardActions.tsx';
import { LoanDeadline } from './LoanDeadline.tsx';
import type { LoanCardHandlers } from './loanDialogs.ts';
import { LoanStatusBadge } from './LoanStatusBadge.tsx';
import { ReviewNotice } from './ReviewNotice.tsx';

interface LoanCardProps {
  overview: LoanOverview;
  isProcessing: boolean;
  handlers: LoanCardHandlers;
}

/** One loan in "Moje půjčky"; the buttons mirror the actions the server allows. */
export function LoanCard({ overview, isProcessing, handlers }: LoanCardProps) {
  const { loan, item, side, counterpart, agreedHandover, review, dispute } = overview;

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

        <LoanDeadline loan={loan} />
        {agreedHandover && (
          <p className="mt-2 text-sm">
            {loan.status === 'APPROVED' ? 'Domluvené předání' : 'Domluvené vrácení'}:{' '}
            <b>{formatDateWithWeekday(agreedHandover.date)}</b> v <b>{agreedHandover.time}</b> · {agreedHandover.place}
          </p>
        )}
        <ExtensionNotice overview={overview} />
        {dispute && <DisputeNotice summary={dispute} />}
        {review && <ReviewNotice review={review} />}
      </div>

      <LoanCardActions overview={overview} isProcessing={isProcessing} handlers={handlers} />
    </Card>
  );
}
