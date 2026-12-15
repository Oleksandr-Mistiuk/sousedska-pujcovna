import type { AuditEntry, CatalogAuditAction, DisputeAuditAction } from '../../../types/audit.ts';
import type { Dispute } from '../../../types/dispute.ts';
import { nextId, nowIso, state } from './serverState.ts';

/** The log is kept newest first. */
function append(entry: AuditEntry): void {
  state.db.auditLog.unshift(entry);
}

/** Appends a decision about a dispute to the audit log; `null` actor = the system. */
export function recordAudit(
  action: DisputeAuditAction,
  dispute: Pick<Dispute, 'id' | 'buildingId'>,
  actorId: string | null,
): void {
  append({ id: nextId('audit'), at: nowIso(), actorId, buildingId: dispute.buildingId, action, disputeId: dispute.id });
}

interface CatalogAuditSubject {
  buildingId: string;
  subjectId: string;
  subjectLabel: string;
}

/** Appends a change made by a local administrator in the catalog settings (UC13). */
export function recordCatalogAudit(action: CatalogAuditAction, subject: CatalogAuditSubject, actorId: string): void {
  append({ id: nextId('audit'), at: nowIso(), actorId, action, ...subject });
}
