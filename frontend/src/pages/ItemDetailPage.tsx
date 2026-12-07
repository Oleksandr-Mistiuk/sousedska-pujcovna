import { useParams } from 'react-router';
import { ItemDetailContent } from '../components/reservation/ItemDetailContent.tsx';
import { BackLink } from '../components/ui/BackLink.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { useItemDetail } from '../hooks/useItemDetail.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** UC2 – item detail with availability calendar and reservation with a 15-minute TTL lock. */
export function ItemDetailPage() {
  const { itemId = '' } = useParams();
  const detail = useItemDetail(itemId);

  return (
    <>
      <BackLink to="/catalog" label="Zpět do katalogu" />
      {detail.error !== undefined ? (
        <EmptyState title="Předmět nelze zobrazit" description={getErrorMessage(detail.error)} />
      ) : detail.data ? (
        // A different item gets a fresh reservation state (and releases the previous lock).
        <ItemDetailContent key={detail.data.item.id} entry={detail.data} />
      ) : (
        <LoadingIndicator label="Načítání předmětu…" />
      )}
    </>
  );
}
