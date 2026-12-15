import { useState } from 'react';
import type { ActionResult } from '../../types/feedback.ts';
import type { Dispute } from '../../types/dispute.ts';
import {
  APPEAL_WINDOW_HOURS,
  CLAIM_STEP_CZK,
  LOCAL_DECISION_DEADLINE_HOURS,
  MAX_DISPUTE_TEXT_LENGTH,
} from '../../utils/disputePolicy.ts';
import { formatCzk } from '../../utils/format.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { RangeField } from '../ui/RangeField.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';
import { DepositSplit } from './DepositSplit.tsx';

interface DisputeDecisionFormProps {
  dispute: Dispute;
  /** The global administrator's decision (UC17) is final, a local one can be appealed. */
  isFinal: boolean;
  isDeciding: boolean;
  onDecide: (ownerAmount: number, justification: string) => Promise<ActionResult>;
}

/** UC10/UC17 – the arbiter splits the held deposit and justifies the decision. */
export function DisputeDecisionForm({ dispute, isFinal, isDeciding, onDecide }: DisputeDecisionFormProps) {
  const [ownerAmount, setOwnerAmount] = useState(dispute.claimAmount);
  const [justification, setJustification] = useState('');
  const [error, setError] = useState<string | null>(null);

  const decide = async () => {
    if (!justification.trim()) {
      setError('Zapište prosím odůvodnění rozhodnutí.');
      return;
    }
    setError(null);
    const result = await onDecide(ownerAmount, justification);
    if (!result.ok) setError(result.message);
  };

  return (
    <Card title={isFinal ? 'Finální rozhodnutí o kauci' : 'Rozhodnutí o kauci'} className="lg:sticky lg:top-6">
      <p className="mb-3 text-muted">
        Zadržená kauce <b className="text-ink">{formatCzk(dispute.deposit)}</b> · vlastník požaduje{' '}
        {formatCzk(dispute.claimAmount)}
      </p>
      <RangeField
        label="Přiznat vlastníkovi z kauce"
        value={ownerAmount}
        min={0}
        max={dispute.deposit}
        step={CLAIM_STEP_CZK}
        valueText={formatCzk(ownerAmount)}
        onChange={setOwnerAmount}
      />
      <DepositSplit ownerAmount={ownerAmount} deposit={dispute.deposit} />
      <div className="my-3 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setOwnerAmount(0);
          }}
        >
          Zamítnout nárok
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setOwnerAmount(dispute.claimAmount);
          }}
        >
          Přiznat požadovaných {formatCzk(dispute.claimAmount)}
        </Button>
      </div>
      <TextAreaField
        label="Odůvodnění rozhodnutí *"
        rows={4}
        placeholder="Na základě fotodokumentace, časové osy a stanovisek…"
        value={justification}
        maxLength={MAX_DISPUTE_TEXT_LENGTH}
        onChange={setJustification}
      />
      {error && (
        <Alert tone="danger" className="mt-3">
          {error}
        </Alert>
      )}
      <Button className="mt-3 w-full" disabled={isDeciding} onClick={() => void decide()}>
        {isFinal ? 'Vydat konečné rozhodnutí' : 'Vydat rozhodnutí a uzavřít spor'}
      </Button>
      <p className="mt-2 text-[13px] text-muted">
        {isFinal
          ? 'Rozhodnutí platformy je konečné, odvolat se proti němu nelze. Obě strany ho uvidí ve svých výpůjčkách.'
          : `Rozhodnutí je pro obě strany závazné; do ${String(APPEAL_WINDOW_HOURS)} h se mohou odvolat k podpoře platformy. Lhůta pro rozhodnutí je ${String(LOCAL_DECISION_DEADLINE_HOURS)} h od přiřazení, poté se spor eskaluje automaticky.`}
      </p>
    </Card>
  );
}
