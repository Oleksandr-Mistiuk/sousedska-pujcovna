import type { DisputeStatus } from '../../types/dispute.ts';
import { DISPUTE_STATUS_LABELS } from '../../utils/disputeMessages.ts';
import { Badge, type BadgeTone } from '../ui/Badge.tsx';

const TONES: Record<DisputeStatus, BadgeTone> = {
  OPEN: 'warning',
  IN_REVIEW_LOCAL: 'info',
  ESCALATED_GLOBAL: 'danger',
  RESOLVED: 'success',
  DISMISSED: 'success',
};

export function DisputeStatusBadge({ status }: { status: DisputeStatus }) {
  return <Badge tone={TONES[status]}>{DISPUTE_STATUS_LABELS[status]}</Badge>;
}
