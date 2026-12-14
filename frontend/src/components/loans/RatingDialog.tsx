import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ActionResult } from '../../hooks/useLoanActions.ts';
import type { LoanOverview } from '../../types/loan.ts';
import type { ReviewInput } from '../../types/review.ts';
import { MAX_REVIEW_LENGTH, MAX_STARS } from '../../utils/ratingPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Modal } from '../ui/Modal.tsx';
import { StarRatingInput } from '../ui/StarRatingInput.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';

interface RatingDialogProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onSubmit: (input: ReviewInput) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC8 – blind rating of the other party. */
export function RatingDialog({ overview, isProcessing, onSubmit, onClose }: RatingDialogProps) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const { error, setError, handleResult } = useDialogResult(onClose);

  const submit = async () => {
    if (stars === 0) {
      setError('Zvolte prosím počet hvězdiček.');
      return;
    }
    handleResult(await onSubmit({ stars, comment }));
  };

  return (
    <Modal
      title="Ohodnotit výpůjčku"
      description={`${overview.counterpart.fullName} · ${overview.item.title}`}
      onClose={onClose}
    >
      <StarRatingInput label="Počet hvězdiček" value={stars} max={MAX_STARS} onChange={setStars} />
      <TextAreaField
        label="Komentář"
        hint="(nepovinné)"
        placeholder="Průběh předání, komunikace, stav věci"
        value={comment}
        maxLength={MAX_REVIEW_LENGTH}
        onChange={setComment}
      />
      {error && (
        <Alert tone="danger" className="mt-3">
          {error}
        </Alert>
      )}
      <p className="mt-2 text-[13px] text-muted">Hodnocení je zaslepené – protistrana ho uvidí, až ohodnotí i ona.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={isProcessing} onClick={() => void submit()}>
          Odeslat hodnocení
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Později
        </Button>
      </div>
    </Modal>
  );
}
