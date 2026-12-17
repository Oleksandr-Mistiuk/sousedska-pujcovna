import type { IsoDateTime } from './common.ts';
import type { Item } from './item.ts';
import type { Loan } from './loan.ts';
import type { ChatMessage } from './message.ts';
import type { UserSummary } from './user.ts';

export type ProblemKind = 'DAMAGE' | 'MISSING_PART' | 'LATE_RETURN';

/**
 * Life cycle of a dispute about the deposit (UC9, UC10, UC17):
 * the parties first try to agree, then a local administrator decides, and an appeal or a conflict
 * of interest moves the dispute to the global administrator.
 */
export type DisputeStatus = 'OPEN' | 'IN_REVIEW_LOCAL' | 'ESCALATED_GLOBAL' | 'RESOLVED' | 'DISMISSED';

export type EscalationReason = 'CONFLICT_OF_INTEREST' | 'NO_LOCAL_ADMIN' | 'APPEAL' | 'LOCAL_ADMIN_INACTIVE';

/** Who closed the dispute. */
export type DecisionLevel = 'AGREEMENT' | 'LOCAL' | 'GLOBAL';

export interface DisputeEvidence {
  /** Downscaled photo; `null` for seed evidence described only by its caption. */
  imageUrl: string | null;
  /** Optional description; the UI falls back to a label of the stage. */
  caption: string;
  /** Attached to the damage report, or added later with an appeal. */
  stage: 'REPORT' | 'APPEAL';
  addedById: string;
  addedAt: IsoDateTime;
}

export interface DisputeResolution {
  /** Part of the deposit the owner keeps; the borrower gets the rest back. */
  ownerAmount: number;
  borrowerAmount: number;
  justification: string;
  level: DecisionLevel;
  /** `null` for an agreement of the parties. */
  decidedById: string | null;
  decidedAt: IsoDateTime;
}

export interface DisputeEscalation {
  reason: EscalationReason;
  /** The appellant's reason, empty for automatic escalations. */
  note: string;
  at: IsoDateTime;
}

export interface Dispute {
  id: string;
  loanId: string;
  buildingId: string;
  ownerId: string;
  borrowerId: string;
  kind: ProblemKind;
  description: string;
  claimAmount: number;
  /** Deposit held when the problem was reported. */
  deposit: number;
  evidence: DisputeEvidence[];
  borrowerStatement: string;
  status: DisputeStatus;
  /** Local administrator who arbitrates the dispute. */
  arbiterId: string | null;
  assignedAt: IsoDateTime | null;
  escalation: DisputeEscalation | null;
  resolution: DisputeResolution | null;
  /** Local decision replaced by an appeal. */
  appealedResolution: DisputeResolution | null;
  createdAt: IsoDateTime;
  /** Optimistic-locking version, like `Loan.version`. */
  version: number;
}

/** What a party of the dispute can do right now. */
export type DisputeAction =
  /** The borrower agrees with the claimed amount – the dispute ends by agreement. */
  | 'ACCEPT_CLAIM'
  | 'SUBMIT_TO_ARBITRATION'
  /** Appeal against the local decision within the appeal window. */
  | 'APPEAL';

/** Dispute shown on the loan card of a party. */
export interface DisputeSummary {
  dispute: Dispute;
  arbiterName: string | null;
  decidedByName: string | null;
  /** Until when the local decision can be appealed, `null` when it cannot. */
  appealDeadline: IsoDateTime | null;
  actions: DisputeAction[];
}

/** Row of the dispute list of an administrator. */
export interface DisputeListEntry {
  dispute: Dispute;
  itemTitle: string;
  owner: UserSummary;
  borrower: UserSummary;
  /** The administrator is a party of the dispute and cannot see or decide it. */
  isConflictOfInterest: boolean;
  canDecide: boolean;
}

/** Everything an arbiter needs to decide (UC10). */
export interface DisputeDetail {
  dispute: Dispute;
  loan: Loan;
  item: Item;
  owner: UserSummary;
  borrower: UserSummary;
  arbiterName: string | null;
  decidedByName: string | null;
  /** The loan conversation, attached as evidence. Other private chats stay hidden. */
  messages: ChatMessage[];
  canDecide: boolean;
}

export interface DisputeVersionInput {
  expectedVersion: number;
}

export interface ProblemReportInput {
  expectedVersion: number;
  kind: ProblemKind;
  description: string;
  photoUrls: string[];
  claimAmount: number;
}

export interface ArbitrationInput extends DisputeVersionInput {
  /** Required from the borrower – why they disagree with the claim. */
  statement: string;
}

export interface AppealInput extends DisputeVersionInput {
  reason: string;
  photoUrl: string | null;
}

export interface DisputeDecisionInput extends DisputeVersionInput {
  ownerAmount: number;
  justification: string;
}
