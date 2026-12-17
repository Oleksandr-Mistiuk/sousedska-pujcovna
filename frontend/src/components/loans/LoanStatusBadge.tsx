import type { LoanStatus } from '../../types/loan.ts';
import { LOAN_STATUS_LABELS } from '../../utils/loanMessages.ts';
import { Badge, type BadgeTone } from '../ui/Badge.tsx';

const STATUS_TONES: Record<LoanStatus, BadgeTone> = {
  PENDING: 'warning',
  APPROVED: 'info',
  ACTIVE: 'primary',
  RETURNED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  OVERDUE: 'danger',
  DISPUTE: 'danger',
  RESOLVED: 'success',
};

export function LoanStatusBadge({ status }: { status: LoanStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{LOAN_STATUS_LABELS[status]}</Badge>;
}
