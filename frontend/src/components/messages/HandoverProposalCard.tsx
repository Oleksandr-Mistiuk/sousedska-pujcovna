import type { HandoverProposalMessage, HandoverProposalStatus } from '../../types/message.ts';
import { PROPOSAL_STATUS_LABELS } from '../../utils/chatMessages.ts';
import { formatDateWithWeekday, formatTimestamp } from '../../utils/date.ts';
import { Badge, type BadgeTone } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { SummaryList } from '../ui/SummaryList.tsx';

const STATUS_TONES: Record<HandoverProposalStatus, BadgeTone> = {
  PROPOSED: 'warning',
  CONFIRMED: 'success',
  SUPERSEDED: 'neutral',
};

interface HandoverProposalCardProps {
  proposal: HandoverProposalMessage;
  authorName: string;
  /** The current user may accept this proposal (decided by the server). */
  canRespond: boolean;
  isDisabled: boolean;
  onConfirm: () => void;
  onCounterPropose: () => void;
}

/** Proposed day, time and place of a handover (UC4). */
export function HandoverProposalCard(props: HandoverProposalCardProps) {
  const { proposal } = props;
  return (
    <div className="w-full max-w-95 self-center rounded-2xl border border-t-4 border-line border-t-highlight bg-card p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <strong>Návrh předání</strong>
        <Badge tone={STATUS_TONES[proposal.status]}>{PROPOSAL_STATUS_LABELS[proposal.status]}</Badge>
      </div>
      <SummaryList
        rows={[
          { label: 'Den', value: formatDateWithWeekday(proposal.date) },
          { label: 'Čas', value: proposal.time },
          { label: 'Místo', value: proposal.place },
        ]}
      />
      <p className="mt-2 text-[13px] text-muted">
        Navrhl(a) {props.authorName} · {formatTimestamp(proposal.createdAt)}
      </p>
      {props.canRespond && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="success" size="sm" disabled={props.isDisabled} onClick={props.onConfirm}>
            Potvrdit
          </Button>
          <Button variant="secondary" size="sm" disabled={props.isDisabled} onClick={props.onCounterPropose}>
            Navrhnout jiný termín
          </Button>
        </div>
      )}
    </div>
  );
}
