import { useState } from 'react';
import type { ActionResult } from '../../types/feedback.ts';
import type { AccountBlockInput, AccountBlockKind } from '../../types/platform.ts';
import { isValidBlockValue, MAX_BLOCK_REASON_LENGTH } from '../../utils/platformPolicy.ts';
import { BLOCK_KIND_LABELS } from '../../utils/platformMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { Select } from '../ui/Select.tsx';
import { TextField } from '../ui/TextField.tsx';

const KIND_OPTIONS = (['EMAIL', 'IP_RANGE'] as const).map((kind) => ({ value: kind, label: BLOCK_KIND_LABELS[kind] }));

interface AccountBlockFormProps {
  isSaving: boolean;
  onCreate: (input: AccountBlockInput) => Promise<ActionResult>;
}

/** New platform-wide block of an e-mail address or an IPv4 range. */
export function AccountBlockForm({ isSaving, onCreate }: AccountBlockFormProps) {
  const [kind, setKind] = useState<AccountBlockKind>('EMAIL');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!isValidBlockValue(kind, value)) {
      setError(kind === 'EMAIL' ? 'Zadejte platný e-mail.' : 'Zadejte rozsah IP ve tvaru 10.0.0.0/24.');
      return;
    }
    if (reason.trim() === '') {
      setError('Uveďte důvod blokace.');
      return;
    }
    const result = await onCreate({ kind, value, reason });
    if (result.ok) {
      setValue('');
      setReason('');
      setError(null);
    } else {
      setError(result.message);
    }
  };

  return (
    <Card title="Nová blokace">
      <form
        noValidate
        className="grid items-start gap-3 md:grid-cols-[160px_minmax(0,1fr)_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Select
          label="Typ"
          isLabelVisible
          value={kind}
          options={KIND_OPTIONS}
          onChange={(next) => {
            setKind(next);
            setError(null);
          }}
        />
        <TextField
          label="Hodnota"
          value={value}
          placeholder={kind === 'EMAIL' ? 'adresa@domena.cz' : '10.0.0.0/24'}
          onChange={(next) => {
            setValue(next);
            setError(null);
          }}
        />
        <TextField
          label="Důvod"
          value={reason}
          maxLength={MAX_BLOCK_REASON_LENGTH}
          onChange={(next) => {
            setReason(next);
            setError(null);
          }}
        />
        <Button type="submit" variant="danger" disabled={isSaving} className="md:mt-7.5">
          Zablokovat
        </Button>
      </form>
      {error && (
        <Alert tone="danger" className="mt-3">
          {error}
        </Alert>
      )}
    </Card>
  );
}
