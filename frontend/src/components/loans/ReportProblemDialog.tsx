import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ProblemDetails } from '../../hooks/useLoanActions.ts';
import type { ActionResult } from '../../types/feedback.ts';
import { usePhotoList } from '../../hooks/usePhotoList.ts';
import type { ProblemKind } from '../../types/dispute.ts';
import type { LoanOverview } from '../../types/loan.ts';
import {
  arePhotosRequired,
  CLAIM_STEP_CZK,
  isValidClaim,
  MAX_DISPUTE_PHOTOS,
  MAX_DISPUTE_TEXT_LENGTH,
  suggestedClaim,
} from '../../utils/disputePolicy.ts';
import { PROBLEM_KIND_LABELS } from '../../utils/disputeMessages.ts';
import { formatCzk } from '../../utils/format.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { ImagePickerButton } from '../ui/ImagePickerButton.tsx';
import { Modal } from '../ui/Modal.tsx';
import { PhotoThumbnail } from '../ui/PhotoThumbnail.tsx';
import { Select } from '../ui/Select.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';
import { TextField } from '../ui/TextField.tsx';

const KIND_OPTIONS = (Object.keys(PROBLEM_KIND_LABELS) as ProblemKind[]).map((kind) => ({
  value: kind,
  label: PROBLEM_KIND_LABELS[kind],
}));

interface ReportProblemDialogProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onSubmit: (details: ProblemDetails) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC9 – the owner documents a problem and proposes a deduction from the deposit. */
export function ReportProblemDialog({ overview, isProcessing, onSubmit, onClose }: ReportProblemDialogProps) {
  const { loan, item, counterpart } = overview;
  const [kind, setKind] = useState<ProblemKind>('DAMAGE');
  const [description, setDescription] = useState('');
  const [claim, setClaim] = useState(String(suggestedClaim(loan.deposit)));
  const photos = usePhotoList(MAX_DISPUTE_PHOTOS);
  const { error, setError, handleResult } = useDialogResult(onClose);
  const isBusy = isProcessing || photos.isProcessing;

  const submit = async () => {
    const claimAmount = Number(claim);
    if (!description.trim() || (arePhotosRequired(kind) && photos.imageUrls.length === 0)) {
      setError('Vyplňte prosím popis škody a přiložte fotografie.');
      return;
    }
    if (!isValidClaim(claimAmount, loan.deposit)) {
      setError(`Srážka musí být mezi 1 Kč a ${formatCzk(loan.deposit)}.`);
      return;
    }
    handleResult(await onSubmit({ kind, description, photoUrls: photos.imageUrls, claimAmount }));
  };

  return (
    <Modal
      title="Nahlásit problém"
      description={`${item.title} · vypůjčitel ${counterpart.fullName} · kauce ${formatCzk(loan.deposit)}`}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <Select label="Typ problému" isLabelVisible value={kind} options={KIND_OPTIONS} onChange={setKind} />
        <TextAreaField
          label="Popis vzniklé škody *"
          placeholder="Co přesně je poškozené nebo chybí"
          value={description}
          maxLength={MAX_DISPUTE_TEXT_LENGTH}
          onChange={setDescription}
        />

        <div>
          <p className="mb-1.5 text-[15px] font-semibold">
            Průkazné fotografie {arePhotosRequired(kind) ? '*' : <span className="font-normal text-muted">(nepovinné)</span>}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {photos.imageUrls.map((imageUrl, index) => (
              <PhotoThumbnail
                key={imageUrl}
                imageUrl={imageUrl}
                alt={`Fotografie ${String(index + 1)}`}
                onRemove={() => {
                  photos.remove(index);
                }}
              />
            ))}
            {photos.canAdd && (
              <ImagePickerButton label="Přidat fotografii" size="sm" isDisabled={isBusy} onSelect={(file) => void photos.add(file)}>
                Přidat fotografii
              </ImagePickerButton>
            )}
          </div>
          <p className="mt-1 text-[13px] text-muted">
            Nejvýše {MAX_DISPUTE_PHOTOS} fotografie. U nevrácení v termínu nejsou fotografie povinné.
          </p>
          {photos.isProcessing && <p className="text-sm text-muted">Zmenšujeme fotografii…</p>}
          {photos.error && <Alert tone="danger">{photos.error}</Alert>}
        </div>

        <TextField
          label="Navrhovaná srážka z kauce (Kč) *"
          type="number"
          min={String(CLAIM_STEP_CZK)}
          max={String(loan.deposit)}
          step={String(CLAIM_STEP_CZK)}
          value={claim}
          onChange={setClaim}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" disabled={isBusy} onClick={() => void submit()}>
            Odeslat hlášení
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Zrušit
          </Button>
        </div>
      </div>
    </Modal>
  );
}
