import type { ActionResult } from '../../types/feedback.ts';
import type { DisputeDetail } from '../../types/dispute.ts';
import { formatDate } from '../../utils/date.ts';
import { buildDisputeTimeline, ESCALATION_REASON_TEXTS } from '../../utils/disputeMessages.ts';
import { MessageList } from '../messages/MessageList.tsx';
import { Alert } from '../ui/Alert.tsx';
import { Card } from '../ui/Card.tsx';
import { Timeline } from '../ui/Timeline.tsx';
import { DisputeDecisionForm } from './DisputeDecisionForm.tsx';
import { DisputeOutcome } from './DisputeOutcome.tsx';
import { DisputeProtocol } from './DisputeProtocol.tsx';
import { EvidenceGallery } from './EvidenceGallery.tsx';

interface DisputeCaseFileProps {
  detail: DisputeDetail;
  viewerId: string;
  isGlobalAdmin: boolean;
  isDeciding: boolean;
  onDecide: (ownerAmount: number, justification: string) => Promise<ActionResult>;
}

/** Everything the arbiter needs on one screen (UC10, UC17); the decision panel stays beside it. */
export function DisputeCaseFile({ detail, viewerId, isGlobalAdmin, isDeciding, onDecide }: DisputeCaseFileProps) {
  const { dispute, loan, owner, borrower, arbiterName, messages, canDecide } = detail;
  const timeline = buildDisputeTimeline(loan, dispute, arbiterName);

  return (
    <>
      {dispute.escalation && dispute.status === 'ESCALATED_GLOBAL' && (
        <Alert tone="danger" className="mb-3.5">
          <b>Důvod eskalace:</b> {ESCALATION_REASON_TEXTS[dispute.escalation.reason]}
          {dispute.escalation.note && ` – „${dispute.escalation.note}“`}
        </Alert>
      )}
      <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <DisputeProtocol detail={detail} />
          <EvidenceGallery detail={detail} />
          <Card title="Stanovisko vypůjčitele" className="mb-3.5">
            <blockquote className="border-l-3 border-line px-3.5 py-2 text-muted italic">
              „{dispute.borrowerStatement || 'Vypůjčitel se zatím nevyjádřil.'}“
            </blockquote>
          </Card>
          <Card title="Časová osa výpůjčky" className="mb-3.5">
            <Timeline
              items={timeline.map((entry, index) => ({
                key: `${entry.date}-${String(index)}`,
                title: formatDate(entry.date),
                description: entry.text,
              }))}
            />
          </Card>
          <Card title="Chat výpůjčky" className="mb-3.5">
            <p className="mb-2.5 text-[13px] text-muted">
              Komunikace k této výpůjčce je ke sporu připojena jako důkaz. Ostatní soukromé chaty obyvatel arbitr nevidí.
            </p>
            <div className="overflow-hidden rounded-[10px] border border-line">
              <MessageList
                messages={messages}
                participants={[owner, borrower]}
                currentUserId={viewerId}
                confirmableProposalId={null}
                isDisabled
                onConfirmProposal={() => undefined}
                onCounterPropose={() => undefined}
              />
            </div>
          </Card>
        </div>
        <div className="min-w-0">
          {canDecide ? (
            <DisputeDecisionForm dispute={dispute} isFinal={isGlobalAdmin} isDeciding={isDeciding} onDecide={onDecide} />
          ) : (
            <DisputeOutcome detail={detail} isGlobalAdmin={isGlobalAdmin} />
          )}
        </div>
      </div>
    </>
  );
}
