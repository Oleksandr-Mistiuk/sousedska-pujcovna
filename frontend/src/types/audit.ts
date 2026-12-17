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

/** Membership and administrators of a building (UC14–UC16). */
export type CommunityAuditAction =
  | 'MEMBER_VERIFIED_BY_CODE'
  | 'MEMBERSHIP_APPROVED'
  | 'MEMBERSHIP_REJECTED'
  | 'INVITE_CODE_REGENERATED'
  | 'RESIDENT_DEACTIVATED'
  | 'CANDIDACY_SUBMITTED'
  | 'ADMIN_NOMINATED'
  | 'CANDIDACY_APPROVED'
  | 'CANDIDACY_REJECTED'
  | 'NOMINATION_ACCEPTED'
  | 'NOMINATION_DECLINED';

/** Platform-wide settings of the global administrator. */
export type PlatformAuditAction =
  | 'ACCOUNT_BLOCKED'
  | 'ACCOUNT_UNBLOCKED'
  | 'GLOBAL_CATEGORY_CREATED'
  | 'GLOBAL_CATEGORY_DELETED';

export type SubjectAuditAction = CatalogAuditAction | CommunityAuditAction | PlatformAuditAction;

export type AuditAction = DisputeAuditAction | SubjectAuditAction;

interface AuditEntryBase {
  id: string;
  at: IsoDateTime;
  /** `null` for automatic actions of the system. */
  actorId: string | null;
}

/** Record of a decision about a dispute; shown to the global administrator in UC17. */
export interface DisputeAuditEntry extends AuditEntryBase {
  action: DisputeAuditAction;
  buildingId: string;
  disputeId: string;
}

/** Record of an administrative change of a category, offer, account, candidacy or block. */
export interface SubjectAuditEntry extends AuditEntryBase {
  action: SubjectAuditAction;
  /** `null` for platform-wide settings. */
  buildingId: string | null;
  /** Id of the changed record (category, offer, user, candidacy, block); the building id for house rules. */
  subjectId: string;
  /** Name of the subject at the time of the action, so the log stays readable after a deletion. */
  subjectLabel: string;
}

export type AuditEntry = DisputeAuditEntry | SubjectAuditEntry;
