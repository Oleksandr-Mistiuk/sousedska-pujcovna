import type { IsoDateTime } from './common.ts';

export type DisputeAuditAction =
  | 'DISPUTE_OPENED'
  | 'DISPUTE_ASSIGNED'
  | 'DISPUTE_ESCALATED'
  | 'DISPUTE_SETTLED_BY_AGREEMENT'
  | 'DISPUTE_DECIDED'
  | 'DISPUTE_APPEALED';

/** Administration of the building's catalog (UC13). */
export type CatalogAuditAction =
  | 'CATEGORY_CREATED'
  | 'CATEGORY_DELETED'
  | 'HOUSE_RULES_PUBLISHED'
  | 'OFFER_HIDDEN'
  | 'OFFER_RESTORED';

export type AuditAction = DisputeAuditAction | CatalogAuditAction;

interface AuditEntryBase {
  id: string;
  at: IsoDateTime;
  /** `null` for automatic actions of the system. */
  actorId: string | null;
  buildingId: string;
}

/** Record of a decision about a dispute; shown to the global administrator in UC17. */
export interface DisputeAuditEntry extends AuditEntryBase {
  action: DisputeAuditAction;
  disputeId: string;
}

/** Record of a change of the building's catalog settings or of a moderated offer. */
export interface CatalogAuditEntry extends AuditEntryBase {
  action: CatalogAuditAction;
  /** Id of the category or offer; the building id for house rules. */
  subjectId: string;
  /** Name of the subject at the time of the action, so the log stays readable after a deletion. */
  subjectLabel: string;
}

export type AuditEntry = DisputeAuditEntry | CatalogAuditEntry;
