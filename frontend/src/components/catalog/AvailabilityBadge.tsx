import type { IsoDate } from '../../types/common.ts';
import { formatShortDate } from '../../utils/date.ts';
import { Badge } from '../ui/Badge.tsx';

export function AvailabilityBadge({ borrowedUntil }: { borrowedUntil: IsoDate | null }) {
  return borrowedUntil ? (
    <Badge tone="warning">Vypůjčeno do {formatShortDate(borrowedUntil)}</Badge>
  ) : (
    <Badge tone="success">Dostupné</Badge>
  );
}
