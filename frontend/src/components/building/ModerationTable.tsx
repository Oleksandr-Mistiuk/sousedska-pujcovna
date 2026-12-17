import type { ModeratedOffer } from '../../types/item.ts';
import { OfferStatusBadge } from '../offers/OfferStatusBadge.tsx';
import { Button } from '../ui/Button.tsx';
import { DataTable } from '../ui/DataTable.tsx';

interface ModerationTableProps {
  entries: ModeratedOffer[];
  pendingItemId: string | null;
  onHide: (offer: ModeratedOffer) => void;
  onRestore: (offer: ModeratedOffer) => void;
}

/** Published offers of the building with the moderation action that fits their state (UC13). */
export function ModerationTable({ entries, pendingItemId, onHide, onRestore }: ModerationTableProps) {
  return (
    <DataTable
      columns={['Předmět', 'Vlastník', 'Stav', 'Akce']}
      rows={entries.map((offer) => {
        const { item, owner } = offer;
        const isHidden = item.moderation !== null;
        return {
          key: item.id,
          cells: [
            <span key="title" className="flex flex-col">
              <b>{item.title}</b>
              {item.moderation && <span className="text-[13px] text-muted">Důvod: {item.moderation.reason}</span>}
            </span>,
            `${owner.fullName} · byt ${owner.flatNumber}`,
            <span key="status" className="flex flex-wrap gap-1.5">
              <OfferStatusBadge item={item} />
            </span>,
            <Button
              key="action"
              variant={isHidden ? 'secondary' : 'danger'}
              size="sm"
              disabled={pendingItemId === item.id}
              onClick={() => {
                if (isHidden) onRestore(offer);
                else onHide(offer);
              }}
            >
              {isHidden ? 'Znovu zobrazit' : 'Skrýt z katalogu'}
            </Button>,
          ],
        };
      })}
    />
  );
}
