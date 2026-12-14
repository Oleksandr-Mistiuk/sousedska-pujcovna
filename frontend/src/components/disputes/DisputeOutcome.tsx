import type { DisputeDetail } from '../../types/dispute.ts';
import { DECISION_LEVEL_LABELS } from '../../utils/disputeMessages.ts';
import { Card } from '../ui/Card.tsx';
import { DepositSplit } from './DepositSplit.tsx';

/** Result of a closed dispute, or why the viewer cannot decide it. */
export function DisputeOutcome({ detail, isGlobalAdmin }: { detail: DisputeDetail; isGlobalAdmin: boolean }) {
  const { dispute, arbiterName, decidedByName } = detail;
  const { resolution } = dispute;

  if (resolution) {
    return (
      <Card title="Výsledek">
        <DepositSplit ownerAmount={resolution.ownerAmount} deposit={dispute.deposit} />
        {resolution.justification && <p className="mt-3">{resolution.justification}</p>}
        <p className="mt-2 text-[13px] text-muted">
          Rozhodl(a): {decidedByName ?? DECISION_LEVEL_LABELS[resolution.level]}
          {resolution.level === 'GLOBAL' && ' · konečné rozhodnutí'}
        </p>
      </Card>
    );
  }

  let reason: string;
  if (dispute.status === 'ESCALATED_GLOBAL') {
    reason = isGlobalAdmin
      ? 'Finální arbitráž globálního administrátora zatím v ukázkové aplikaci není dostupná.'
      : 'Spor řeší globální administrátor platformy.';
  } else if (dispute.status === 'OPEN') {
    reason = 'Spor zatím čeká na vyjádření stran.';
  } else {
    reason = `Spor je přiřazen jinému správci (${arbiterName ?? 'neznámý'}).`;
  }
  return (
    <Card title="Mimo vaši pravomoc">
      <p className="text-muted">{reason}</p>
    </Card>
  );
}
