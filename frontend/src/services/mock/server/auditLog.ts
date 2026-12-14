import type { AuditAction } from '../../../types/audit.ts';
import type { Dispute } from '../../../types/dispute.ts';
import { nextId, nowIso, state } from './serverState.ts';

/** Appends a decision about a dispute to the audit log (newest first); \`null\` actor = the system. */
export function recordAudit(action: AuditAction, dispute: Pick<Dispute, 'id' | 'buildingId'>, actorId: string | null): void {
  state.db.auditLog.unshift({
    id: nextId('audit'),
    at: nowIso(),
    actorId,
    buildingId: dispute.buildingId,
    action,
    disputeId: dispute.id,
  });
}
