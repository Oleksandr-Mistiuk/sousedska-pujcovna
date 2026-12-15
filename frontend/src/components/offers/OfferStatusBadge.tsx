import type { IsoDate } from '../../types/common.ts';
import type { Item } from '../../types/item.ts';
import { formatShortDate } from '../../utils/date.ts';
import { OFFER_STATUS_LABELS } from '../../utils/offerMessages.ts';
import { Badge, type BadgeTone } from '../ui/Badge.tsx';

const STATUS_TONES: Record<Item['status'], BadgeTone> = {
  DRAFT: 'neutral',
  ACTIVE: 'success',
  PAUSED: 'warning',
};

interface OfferStatusBadgeProps {
  item: Item;
  /** Return date of the running loan, when it is known. */
  borrowedUntil?: IsoDate | null;
}

/** State of an offer as its owner and the administrator see it; a hidden offer gets a second badge. */
export function OfferStatusBadge({ item, borrowedUntil = null }: OfferStatusBadgeProps) {
  return (
    <>
      {item.status === 'ACTIVE' && borrowedUntil !== null ? (
        <Badge tone="primary">Vypůjčeno do {formatShortDate(borrowedUntil)}</Badge>
      ) : (
        <Badge tone={STATUS_TONES[item.status]}>{OFFER_STATUS_LABELS[item.status]}</Badge>
      )}
      {item.moderation && <Badge tone="danger">Skryto správcem</Badge>}
    </>
  );
}
