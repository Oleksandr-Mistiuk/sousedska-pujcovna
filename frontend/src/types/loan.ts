import type { DateRange, IsoDate, IsoDateTime } from './common.ts';
import type { DisputeSummary } from './dispute.ts';
import type { Item } from './item.ts';
import type { HandoverProposalMessage } from './message.ts';
import type { LoanReviewState } from './review.ts';
import type { UserSummary } from './user.ts';

export type LoanStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'ACTIVE'
  | 'RETURNED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'OVERDUE'
  | 'DISPUTE'
  /** A dispute about the loan was closed; the deposit was split (UC9–UC10). */
  | 'RESOLVED';

export type DepositStatus =
  | 'NOT_REQUIRED'
  | 'AWAITING'
  | 'HELD'
  | 'RETURNED'
  | 'DISPUTED'
  /** Split between the owner and the borrower by an agreement or an arbiter's decision. */
  | 'SETTLED'
  | 'VOIDED';

export type ExtensionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** The borrower's latest request to keep the item longer (UC6). */
export interface LoanExtension {
  /** Requested new return date. */
  to: IsoDate;
  reason: string;
  status: ExtensionStatus;
  requestedAt: IsoDateTime;
  decidedAt: IsoDateTime | null;
}

export interface Loan {
  id: string;
  itemId: string;
  borrowerId: string;
  status: LoanStatus;
  from: IsoDate;
  to: IsoDate;
  /** Total fee for the whole loan in CZK. */
  totalFee: number;
  deposit: number;
  depositStatus: DepositStatus;
  note: string;
  createdAt: IsoDateTime;
  decidedAt: IsoDateTime | null;
  handedOverAt: IsoDateTime | null;
  /** When the owner got the item back (UC7), also when the return ended in a dispute (UC9). */
  returnedAt: IsoDateTime | null;
  extension: LoanExtension | null;
  /**
   * Optimistic-locking version, incremented by every change of the loan.
   * Every state-changing request sends the version it was based on.
   */
  version: number;
}

export type ConflictKind = 'OWNER_BLOCK' | 'APPROVED_LOAN' | 'PENDING_LOAN' | 'PENDING_EXTENSION';

/** Overlap of a loan request with another reservation. */
export interface LoanConflict extends DateRange {
  kind: ConflictKind;
  /** A blocking conflict prevents approval; a non-blocking one is only a warning. */
  isBlocking: boolean;
  borrowerName: string | null;
}

export interface LoanRequest {
  loan: Loan;
  item: Item;
  borrower: UserSummary;
  conflicts: LoanConflict[];
}

export type LoanDecision = 'APPROVED' | 'REJECTED';

export interface ResolvedLoanRequest {
  loanId: string;
  itemTitle: string;
  borrowerName: string;
  decision: LoanDecision;
  decidedAt: IsoDateTime;
}

/** A borrower asks the owner to keep the item longer (UC6). */
export interface ExtensionRequest {
  loan: Loan;
  item: Item;
  borrower: UserSummary;
  extension: LoanExtension;
  /** Fee of the whole loan if the extension is approved. */
  newTotalFee: number;
  /** Overlaps of the extra days with other reservations. */
  conflicts: LoanConflict[];
}

export interface LoanRequestsOverview {
  pending: LoanRequest[];
  extensions: ExtensionRequest[];
  resolvedToday: ResolvedLoanRequest[];
}

export interface CreateLoanRequestInput {
  lockId: string;
  note: string;
}

/** Which side of the loan the current user is on. */
export type LoanSide = 'BORROWER' | 'OWNER';

/** Actions the server allows the current user to perform on a loan right now. */
export type LoanAction =
  /** Borrower withdraws a pending request or cancels an approved loan. */
  | 'CANCEL'
  /** Owner decides a pending request on the requests page (UC3). */
  | 'REVIEW_REQUEST'
  /** Owner confirms the handover, or records that it did not happen (UC5). */
  | 'CONFIRM_HANDOVER'
  | 'PROPOSE_HANDOVER'
  | 'SEND_MESSAGE'
  /** Borrower asks to keep the item longer (UC6). */
  | 'REQUEST_EXTENSION'
  /** Owner approves or rejects a pending extension (UC6). */
  | 'DECIDE_EXTENSION'
  /** Owner confirms the return and the refund of the deposit (UC7). */
  | 'CONFIRM_RETURN'
  /** Owner reports damage and claims a part of the deposit (UC9). */
  | 'REPORT_PROBLEM'
  /** Either party rates the other one after the loan (UC8). */
  | 'RATE';

/** Loan seen from the point of view of one participant. */
export interface LoanOverview {
  loan: Loan;
  item: Item;
  side: LoanSide;
  /** The other participant: the owner for a borrower, the borrower for an owner. */
  counterpart: UserSummary;
  /** Handover still ahead that both parties agreed on (UC4): the pickup, or the return of a running loan. */
  agreedHandover: HandoverProposalMessage | null;
  /** Blind rating after the loan ended (UC8), `null` before that. */
  review: LoanReviewState | null;
  /** Dispute about the loan (UC9–UC10), `null` when there is none. */
  dispute: DisputeSummary | null;
  actions: LoanAction[];
}

export interface MyLoans {
  borrowed: LoanOverview[];
  lent: LoanOverview[];
}

/** Precondition of every state-changing request on a loan (optimistic versioning). */
export interface LoanVersionInput {
  expectedVersion: number;
}

export interface HandoverConfirmationInput extends LoanVersionInput {
  conditionChecked: boolean;
  /** Must be `true` when the loan has a deposit. */
  depositReceived: boolean;
  /** Optional record of a minor defect present at handover. */
  defectDescription: string;
  defectPhotoUrl: string | null;
}

/** Why a day cannot be the new return date of an extension. */
export type ExtensionBlock = 'OWNER_BLOCK' | 'BOOKED' | 'TEMPORARILY_LOCKED' | 'BEHIND_BLOCKED' | 'MAX_DURATION';

/** One candidate return date offered by the extension dialog. */
export interface ExtensionOption {
  date: IsoDate;
  /** Length of the whole loan if it ends on this day. */
  totalDays: number;
  totalFee: number;
  /** `null` when the day can be requested. */
  blockedBy: ExtensionBlock | null;
}

export interface ExtensionRequestInput extends LoanVersionInput {
  to: IsoDate;
  reason: string;
}

export interface ReturnConfirmationInput extends LoanVersionInput {
  conditionConfirmed: boolean;
  /** Must be `true` when the loan has a deposit. */
  depositReturned: boolean;
}
