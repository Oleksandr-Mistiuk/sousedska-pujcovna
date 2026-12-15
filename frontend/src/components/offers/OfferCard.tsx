import { Link } from 'react-router';
import type { OwnOffer } from '../../types/item.ts';
import { formatDateRange, todayIso } from '../../utils/date.ts';
import { formatDailyFee, formatDayCount, formatDeposit } from '../../utils/format.ts';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { Card } from '../ui/Card.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { ModerationNotice } from './ModerationNotice.tsx';
import { OfferStatusBadge } from './OfferStatusBadge.tsx';

interface OfferCardProps {
  offer: OwnOffer;
  isProcessing: boolean;
  onPause: () => void;
  onActivate: () => void;
}

/** One offer in "Moje nabídky" (UC12); the buttons follow the state of the offer. */
export function OfferCard({ offer, isProcessing, onPause, onActivate }: OfferCardProps) {
  const { item, borrowedUntil, completedLoans, upcomingLoans } = offer;
  const today = todayIso();
  const upcomingBlocks = item.ownerBlocks.filter((block) => block.to >= today);
  const isDraft = item.status === 'DRAFT';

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
          <OfferStatusBadge item={item} borrowedUntil={borrowedUntil} />
        </div>
        <p className="text-muted">
          {item.category.name} · {formatDailyFee(item.dailyFee)} · kauce {formatDeposit(item.deposit, 'není')} · max.{' '}
          {formatDayCount(item.maxLoanDays)}
        </p>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <span>
            Dokončené výpůjčky <b className="font-semibold text-ink">{completedLoans}</b>
          </span>
          {upcomingLoans > 0 && (
            <span>
              Žádosti a domluvené výpůjčky <b className="font-semibold text-ink">{upcomingLoans}</b>
            </span>
          )}
          {upcomingBlocks.length > 0 && (
            <span>
              Vlastní použití{' '}
              <b className="font-semibold text-ink">{upcomingBlocks.map((block) => formatDateRange(block)).join(', ')}</b>
            </span>
          )}
        </p>
        {isDraft && <p className="mt-1.5 text-sm text-muted">Koncept vidíte jen vy. Po dokončení ho publikujte.</p>}
        {item.moderation && <ModerationNotice moderation={item.moderation} className="mt-2.5" />}
      </div>

      <div className="col-span-full flex flex-wrap gap-2 sm:col-span-1 sm:flex-col sm:items-stretch">
        <Link to={`/offers/${item.id}/edit`} className={buttonClassNames(isDraft ? 'primary' : 'secondary', 'sm')}>
          {isDraft ? 'Dokončit koncept' : 'Upravit předmět'}
        </Link>
        {item.status === 'ACTIVE' && (
          <Button variant="secondary" size="sm" disabled={isProcessing} onClick={onPause}>
            Pozastavit nabídku
          </Button>
        )}
        {item.status === 'PAUSED' && (
          <Button variant="success" size="sm" disabled={isProcessing} onClick={onActivate}>
            Aktivovat nabídku
          </Button>
        )}
        {item.status === 'ACTIVE' && item.moderation === null && (
          <Link to={`/items/${item.id}`} className={buttonClassNames('secondary', 'sm')}>
            Zobrazit v katalogu
          </Link>
        )}
      </div>
    </Card>
  );
}
