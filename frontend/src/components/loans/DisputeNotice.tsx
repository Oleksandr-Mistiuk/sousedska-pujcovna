import type { DisputeSummary } from '../../types/dispute.ts';
import { formatTimestamp } from '../../utils/date.ts';
import {
  DECISION_LEVEL_LABELS,
  describeSplit,
  DISPUTE_STATUS_LABELS,
  ESCALATION_REASON_TEXTS,
  PROBLEM_KIND_LABELS,
} from '../../utils/disputeMessages.ts';
import { formatCzk } from '../../utils/format.ts';
import { Alert } from '../ui/Alert.tsx';

/** Dispute about the loan as its parties see it (UC9, UC10). */
export function DisputeNotice({ summary }: { summary: DisputeSummary }) {
  const { dispute, arbiterName, decidedByName, appealDeadline, actions } = summary;
  const { resolution, escalation } = dispute;
  const isClosed = dispute.status === 'RESOLVED' || dispute.status === 'DISMISSED';

  return (
    <Alert tone={isClosed ? 'success' : 'danger'} className="mt-2.5">
      <p>
        <b>Spor: {PROBLEM_KIND_LABELS[dispute.kind]}</b> · {DISPUTE_STATUS_LABELS[dispute.status]}
      </p>
      <p>{dispute.description}</p>
      <p>
        Navržená srážka z kauce: <b>{formatCzk(dispute.claimAmount)}</b>
      </p>
      {dispute.status === 'IN_REVIEW_LOCAL' && arbiterName && <p>Spor posuzuje správce domu {arbiterName}.</p>}
      {dispute.status === 'ESCALATED_GLOBAL' && escalation && (
        <p>Spor řeší globální administrátor platformy – {ESCALATION_REASON_TEXTS[escalation.reason]}.</p>
      )}
      {resolution && (
        <p>
          <b>
            Rozhodnutí ({decidedByName ?? DECISION_LEVEL_LABELS[resolution.level]}):
          </b>{' '}
          {describeSplit(resolution.ownerAmount, dispute.deposit)}. {resolution.justification}
          {isClosed && ' Vyrovnání proveďte mezi sebou.'}
        </p>
      )}
      {actions.includes('APPEAL') && appealDeadline && (
        <p>Nesouhlasíte-li, můžete se odvolat do {formatTimestamp(appealDeadline)}.</p>
      )}
    </Alert>
  );
}
