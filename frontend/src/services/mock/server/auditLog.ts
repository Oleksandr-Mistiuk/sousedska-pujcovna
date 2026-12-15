import type { AuditEntry, DisputeAuditAction, SubjectAuditAction } from '../../../types/audit.ts';
import type { Dispute } from '../../../types/dispute.ts';
import { nextId, nowIso, state } from './serverState.ts';

/** The log is kept newest first; entries are never changed or removed. */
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

export interface AuditSubject {
  /** `null` for platform-wide settings. */
  buildingId: string | null;
  subjectId: string;
  subjectLabel: string;
}

/** Appends an administrative change (catalog UC13, community UC14–UC16, platform settings). */
export function recordSubjectAudit(action: SubjectAuditAction, subject: AuditSubject, actorId: string | null): void {
  append({ id: nextId('audit'), at: nowIso(), actorId, action, ...subject });
}
