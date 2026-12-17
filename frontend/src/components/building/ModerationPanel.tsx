import { useState } from 'react';
import { useModeration } from '../../hooks/useBuildingCatalog.ts';
import type { ModeratedOffer } from '../../types/item.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { EmptyState } from '../ui/EmptyState.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { HideOfferDialog } from './HideOfferDialog.tsx';
import { ModerationTable } from './ModerationTable.tsx';

/** "Moderace nabídek" tab of UC13. */
export function ModerationPanel() {
  const { offers, pendingItemId, hide, restore } = useModeration();
  const [hiding, setHiding] = useState<ModeratedOffer | null>(null);

  return (
    <>
      <p className="mb-3 text-muted">
        Skrytí nevhodné nabídky ji odstraní z katalogu domu. Vlastník ji dál vidí v Mých nabídkách i s důvodem.
      </p>
      {offers.error !== undefined && <Alert tone="danger">{getErrorMessage(offers.error)}</Alert>}
      {!offers.data && offers.error === undefined && <LoadingIndicator label="Načítání nabídek…" />}
      {offers.data &&
        (offers.data.length === 0 ? (
          <EmptyState title="Žádné nabídky" description="V domě zatím nikdo nic nenabízí." />
        ) : (
          <ModerationTable
            entries={offers.data}
            pendingItemId={pendingItemId}
            onHide={setHiding}
            onRestore={(offer) => void restore(offer.item)}
          />
        ))}
      {hiding && (
        <HideOfferDialog
          offer={hiding}
          isProcessing={pendingItemId === hiding.item.id}
          onConfirm={(reason) => hide(hiding.item, reason)}
          onClose={() => {
            setHiding(null);
          }}
        />
      )}
    </>
  );
}
