import { useState } from 'react';
import type { ActionResult } from '../../types/feedback.ts';
import type { HouseRules, HouseRulesInput } from '../../types/houseRules.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { formatCzk, formatDayCount } from '../../utils/format.ts';
import {
  DEPOSIT_LIMIT_CEILING,
  isDepositAmount,
  LOAN_DAYS_LIMIT_OPTIONS,
  MAX_HOUSE_RULES_TEXT_LENGTH,
} from '../../utils/houseRulesPolicy.ts';
import { parseWholeNumber } from '../../utils/offerPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { Select } from '../ui/Select.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';
import { TextField } from '../ui/TextField.tsx';

const LOAN_DAYS_OPTIONS = LOAN_DAYS_LIMIT_OPTIONS.map((days) => ({ value: String(days), label: formatDayCount(days) }));

interface HouseRulesFormProps {
  rules: HouseRules;
  isPublishing: boolean;
  onPublish: (input: HouseRulesInput) => Promise<ActionResult>;
}

/** The administrator edits and publishes the rules of the building (UC13). */
export function HouseRulesForm({ rules, isPublishing, onPublish }: HouseRulesFormProps) {
  const [text, setText] = useState(rules.text);
  const [maxLoanDays, setMaxLoanDays] = useState(String(rules.maxLoanDays));
  const [maxDeposit, setMaxDeposit] = useState(String(rules.maxDeposit));
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const deposit = parseWholeNumber(maxDeposit);
    if (text.trim() === '') {
      setError('Text pravidel nesmí být prázdný.');
      return;
    }
    if (!isDepositAmount(deposit)) {
      setError(`Maximální kauci zadejte jako celé číslo od 0 do ${formatCzk(DEPOSIT_LIMIT_CEILING)}.`);
      return;
    }
    setError(null);
    const result = await onPublish({ text, maxLoanDays: Number(maxLoanDays), maxDeposit: deposit, expectedVersion: rules.version });
    if (!result.ok) setError(result.message);
  };

  return (
    <Card title="Provozní řád sousedské výpůjčky" className="max-w-190">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <TextAreaField label="Text pravidel" rows={8} value={text} maxLength={MAX_HOUSE_RULES_TEXT_LENGTH} onChange={setText} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Max. délka výpůjčky" isLabelVisible options={LOAN_DAYS_OPTIONS} value={maxLoanDays} onChange={setMaxLoanDays} />
          <TextField label="Max. výše kauce (Kč)" type="number" min="0" step="500" value={maxDeposit} onChange={setMaxDeposit} />
        </div>
        <Alert tone="info">
          Nové limity platí hned pro nové žádosti i nabídky. Nabídky nad limitem se automaticky sníží; běžící a domluvené
          výpůjčky zůstávají beze změny.
        </Alert>
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isPublishing}>
            Publikovat pravidla
          </Button>
          <span className="text-[13px] text-muted">
            Naposledy publikováno {formatDate(dateOfTimestamp(rules.publishedAt))}
          </span>
        </div>
      </form>
    </Card>
  );
}
