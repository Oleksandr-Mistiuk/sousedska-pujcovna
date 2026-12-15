import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ActionResult } from '../../types/feedback.ts';
import type { ModeratedOffer } from '../../types/item.ts';
import { MAX_MODERATION_REASON_LENGTH } from '../../utils/houseRulesPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Modal } from '../ui/Modal.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';

interface HideOfferDialogProps {
  offer: ModeratedOffer;
  isProcessing: boolean;
  onConfirm: (reason: string) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC13 – hiding an inappropriate offer needs a reason the owner will see. */
export function HideOfferDialog({ offer, isProcessing, onConfirm, onClose }: HideOfferDialogProps) {
  const [reason, setReason] = useState('');
  const { error, setError, handleResult } = useDialogResult(onClose);

  const submit = async () => {
    if (reason.trim() === '') {
      setError('Uveďte prosím důvod – vlastník podle něj nabídku upraví.');
      return;
    }
    handleResult(await onConfirm(reason));
  };

  return (
    <Modal
      title="Skrýt nabídku z katalogu"
      description={`${offer.item.title} · ${offer.owner.fullName}, byt ${offer.owner.flatNumber}`}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <TextAreaField
          label="Důvod skrytí *"
          placeholder="Např. nabídka porušuje bod 5 pravidel domu"
          value={reason}
          maxLength={MAX_MODERATION_REASON_LENGTH}
          hint="Vlastník uvidí důvod v Mých nabídkách. Rozpracované výpůjčky pokračují."
          onChange={setReason}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" disabled={isProcessing} onClick={() => void submit()}>
            Skrýt z katalogu
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Zrušit
          </Button>
        </div>
      </div>
    </Modal>
  );
}
