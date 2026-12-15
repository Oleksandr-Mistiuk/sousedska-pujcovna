import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import { useImageAttachment } from '../../hooks/useImageAttachment.ts';
import type { HandoverDetails } from '../../hooks/useLoanActions.ts';
import type { ActionResult } from '../../types/feedback.ts';
import type { LoanOverview } from '../../types/loan.ts';
import { formatCzk } from '../../utils/format.ts';
import { handoverChecklistError } from '../../utils/loanMessages.ts';
import { MAX_PHOTO_CAPTION_LENGTH } from '../../utils/uploadPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Checkbox } from '../ui/Checkbox.tsx';
import { ImagePickerButton } from '../ui/ImagePickerButton.tsx';
import { Modal } from '../ui/Modal.tsx';
import { TextField } from '../ui/TextField.tsx';

interface HandoverDialogProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onConfirm: (details: HandoverDetails) => Promise<ActionResult>;
  onCancelLoan: () => Promise<ActionResult>;
  onClose: () => void;
}

/**
 * UC5 – the owner confirms that the item was checked and handed over and the deposit received.
 * A minor defect can be documented with a photo; it becomes part of the loan conversation.
 */
export function HandoverDialog({ overview, isProcessing, onConfirm, onCancelLoan, onClose }: HandoverDialogProps) {
  const { loan, item, counterpart } = overview;
  const hasDeposit = loan.deposit > 0;
  const [conditionChecked, setConditionChecked] = useState(false);
  const [depositReceived, setDepositReceived] = useState(false);
  const [defectDescription, setDefectDescription] = useState('');
  /** Checklist validation or the server's refusal (e.g. the item is still lent). */
  const { error, setError, handleResult } = useDialogResult(onClose);
  const photo = useImageAttachment();
  const isBusy = isProcessing || photo.isProcessing;

  const handleConfirm = async () => {
    if (!conditionChecked || (hasDeposit && !depositReceived)) {
      setError(handoverChecklistError(hasDeposit));
      return;
    }
    setError(null);
    handleResult(await onConfirm({
      conditionChecked,
      depositReceived: hasDeposit && depositReceived,
      defectDescription,
      defectPhotoUrl: photo.imageUrl,
    }));
  };

  return (
    <Modal
      title="Potvrdit předání"
      description={`${item.title} → ${counterpart.fullName}, byt ${counterpart.flatNumber}`}
      onClose={onClose}
    >
      <div className="flex flex-col">
        <Checkbox
          label="Předmět jsme společně zkontrolovali – je funkční a kompletní"
          isChecked={conditionChecked}
          onChange={setConditionChecked}
        />
        {hasDeposit && (
          <Checkbox
            label={`Převzal(a) jsem vratnou kauci ${formatCzk(loan.deposit)}`}
            isChecked={depositReceived}
            onChange={setDepositReceived}
          />
        )}
      </div>

      <details className="my-2">
        <summary className="min-h-9 cursor-pointer py-1.5 font-semibold">Zdokumentovat drobnou vadu (nepovinné)</summary>
        <div className="mt-2 flex flex-col gap-3">
          <TextField
            label="Popis"
            placeholder="Např. škrábanec na krytu"
            value={defectDescription}
            maxLength={MAX_PHOTO_CAPTION_LENGTH}
            onChange={setDefectDescription}
          />
          <div className="flex flex-wrap items-center gap-3">
            {photo.imageUrl && (
              <img src={photo.imageUrl} alt="Náhled fotografie vady" className="size-20 rounded-[10px] object-cover" />
            )}
            <ImagePickerButton label="Fotografie vady" size="sm" isDisabled={isBusy} onSelect={(file) => void photo.select(file)}>
              {photo.imageUrl ? 'Vyměnit fotografii' : 'Přidat fotografii'}
            </ImagePickerButton>
            {photo.imageUrl && (
              <Button variant="secondary" size="sm" onClick={photo.clear}>
                Odebrat
              </Button>
            )}
          </div>
          {photo.isProcessing && <p className="text-sm text-muted">Zmenšujeme fotografii…</p>}
          {photo.error && <Alert tone="danger">{photo.error}</Alert>}
        </div>
      </details>

      {error && (
        <Alert tone="danger" className="mb-3">
          {error}
        </Alert>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        <Button disabled={isBusy} onClick={() => void handleConfirm()}>
          Potvrdit předání
        </Button>
        <Button variant="danger" disabled={isBusy} onClick={() => void onCancelLoan().then(handleResult)}>
          Stornovat – k předání nedošlo
        </Button>
      </div>
    </Modal>
  );
}
