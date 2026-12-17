import { useState, type SubmitEvent } from 'react';
import type { HandoverProposalInput } from '../../types/message.ts';
import { getMessageForCode } from '../../utils/errorMessages.ts';
import { isWithinQuietHours, MAX_HANDOVER_PLACE_LENGTH } from '../../utils/handoverPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { TextField } from '../ui/TextField.tsx';

interface HandoverProposalFormProps {
  initialValue: HandoverProposalInput;
  minDate: string;
  isSending: boolean;
  /** Resolves to `true` when the proposal was accepted by the server. */
  onSubmit: (input: HandoverProposalInput) => Promise<boolean>;
  onCancel: () => void;
}

/** Day, time and place of a handover; the house quiet hours are checked right away (UC4). */
export function HandoverProposalForm({ initialValue, minDate, isSending, onSubmit, onCancel }: HandoverProposalFormProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  const update = (field: keyof HandoverProposalInput) => (fieldValue: string) => {
    setValue((current) => ({ ...current, [field]: fieldValue }));
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.date || !value.time || value.place.trim() === '') {
      setError('Vyplňte den, čas i místo.');
      return;
    }
    if (isWithinQuietHours(value.time)) {
      setError(getMessageForCode('QUIET_HOURS'));
      return;
    }
    setError(null);
    await onSubmit({ ...value, place: value.place.trim() });
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="border-t border-line p-3.5">
      <h3 className="mb-2.5 font-bold">Navrhnout předání</h3>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr]">
        <TextField label="Den" type="date" min={minDate} value={value.date} onChange={update('date')} isRequired />
        <TextField label="Čas" type="time" value={value.time} onChange={update('time')} isRequired />
        <TextField
          label="Místo převzetí"
          value={value.place}
          maxLength={MAX_HANDOVER_PLACE_LENGTH}
          onChange={update('place')}
          isRequired
        />
      </div>
      {error && (
        <Alert tone="danger" className="mt-3">
          {error}
        </Alert>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" disabled={isSending}>
          Odeslat návrh
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Zrušit
        </Button>
      </div>
    </form>
  );
}
