import type { IsoDateTime } from './common.ts';

export type AuditAction =
  | 'DISPUTE_OPENED'
  | 'DISPUTE_ASSIGNED'
  | 'DISPUTE_ESCALATED'
  | 'DISPUTE_SETTLED_BY_AGREEMENT'
  | 'DISPUTE_DECIDED'
  | 'DISPUTE_APPEALED';

/** Record of a decision about a dispute; shown to the global administrator in UC17. */
export interface AuditEntry {
  id: string;
  at: IsoDateTime;
  /** `null` for automatic actions of the system. */
  actorId: string | null;
  buildingId: string;
  action: AuditAction;
  disputeId: string;
}
