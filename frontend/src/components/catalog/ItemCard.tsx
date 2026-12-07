import { Link } from 'react-router';
import type { CatalogItem, CatalogViewMode } from '../../types/item.ts';
import { classNames } from '../../utils/classNames.ts';
import { formatDailyFee, formatDeposit } from '../../utils/format.ts';
import { Badge } from '../ui/Badge.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { AvailabilityBadge } from './AvailabilityBadge.tsx';

interface ItemCardProps {
  entry: CatalogItem;
  layout: CatalogViewMode;
}

export function ItemCard({ entry, layout }: ItemCardProps) {
  const { item, owner } = entry;
  const isList = layout === 'list';

  return (
    <Link
      to={`/items/${item.id}`}
      className={classNames(
        'flex overflow-hidden rounded-2xl border border-line bg-card text-left transition',
        'hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(20,30,50,.13)]',
        isList ? 'flex-row' : 'flex-col',
      )}
    >
      <ItemPicture
        illustration={item.illustration}
        imageUrl={item.imageUrl}
        tone={item.category.tone}
        className={isList ? 'w-24 flex-none sm:w-36' : 'aspect-4/3'}
      />
      <span className="flex flex-1 flex-col gap-0.75 px-4 pt-3.5 pb-4">
        <span className="text-[13px] font-semibold text-muted">{item.category.name}</span>
        <strong className="leading-snug">{item.title}</strong>
        <span className="text-muted">
          {owner.fullName} · byt {owner.flatNumber}
        </span>
        <span className="my-2 flex flex-wrap justify-between gap-2 font-bold">
          <span>{formatDailyFee(item.dailyFee)}</span>
          <span className="text-sm font-medium text-muted">Kauce {formatDeposit(item.deposit, 'není')}</span>
        </span>
        <span className="flex flex-wrap gap-1.5">
          <AvailabilityBadge borrowedUntil={entry.borrowedUntil} />
          {entry.isOwnedByCurrentUser && <Badge tone="info">Vaše nabídka</Badge>}
        </span>
      </span>
    </Link>
  );
}
