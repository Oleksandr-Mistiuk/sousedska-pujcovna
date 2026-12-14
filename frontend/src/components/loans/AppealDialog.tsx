import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import { useImageAttachment } from '../../hooks/useImageAttachment.ts';
import type { ActionResult } from '../../hooks/useLoanActions.ts';
import { APPEAL_WINDOW_HOURS, MAX_DISPUTE_TEXT_LENGTH } from '../../utils/disputePolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { ImagePickerButton } from '../ui/ImagePickerButton.tsx';
import { Modal } from '../ui/Modal.tsx';
import { PhotoThumbnail } from '../ui/PhotoThumbnail.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';

interface AppealDialogProps {
  isProcessing: boolean;
  onSubmit: (reason: string, photoUrl: string | null) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC10 – a party appeals the local decision to the global administrator. */
export function AppealDialog({ isProcessing, onSubmit, onClose }: AppealDialogProps) {
  const [reason, setReason] = useState('');
  const photo = useImageAttachment();
  const { error, setError, handleResult } = useDialogResult(onClose);
  const isBusy = isProcessing || photo.isProcessing;

  const submit = async () => {
    if (!reason.trim()) {
      setError('Uveďte prosím důvod odvolání.');
      return;
    }
    handleResult(await onSubmit(reason, photo.imageUrl));
  };

  return (
    <Modal
      title="Podat odvolání"
      description={`Odvolání posoudí globální administrátor platformy. Lhůta je ${String(APPEAL_WINDOW_HOURS)} h od rozhodnutí lokálního správce.`}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <TextAreaField
          label="Důvod nesouhlasu *"
          rows={4}
          value={reason}
          maxLength={MAX_DISPUTE_TEXT_LENGTH}
          onChange={setReason}
        />
        <div className="flex flex-wrap items-center gap-3">
          {photo.imageUrl ? (
            <PhotoThumbnail imageUrl={photo.imageUrl} alt="Doplňující fotografie" onRemove={photo.clear} />
          ) : (
            <ImagePickerButton label="Doplňující fotodokumentace" size="sm" isDisabled={isBusy} onSelect={(file) => void photo.select(file)}>
              Přidat fotografii
            </ImagePickerButton>
          )}
        </div>
        {photo.error && <Alert tone="danger">{photo.error}</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={isBusy} onClick={() => void submit()}>
            Odeslat odvolání
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Zrušit
          </Button>
        </div>
      </div>
    </Modal>
  );
}
