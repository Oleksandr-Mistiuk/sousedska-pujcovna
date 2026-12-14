import type { DateRange, IsoDate, IsoDateTime } from './common.ts';
import type { Item } from './item.ts';
import type { HandoverProposalMessage } from './message.ts';
import type { UserSummary } from './user.ts';

export type LoanStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'ACTIVE'
  | 'RETURNED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'OVERDUE'
  | 'DISPUTE';

export type DepositStatus = 'NOT_REQUIRED' | 'AWAITING' | 'HELD' | 'RETURNED' | 'DISPUTED' | 'VOIDED';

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
  /**
   * Optimistic-locking version, incremented by every change of the loan.
   * Every state-changing request sends the version it was based on.
   */
  version: number;
}

export type ConflictKind = 'OWNER_BLOCK' | 'APPROVED_LOAN' | 'PENDING_LOAN';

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

export interface LoanRequestsOverview {
  pending: LoanRequest[];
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
  | 'SEND_MESSAGE';

/** Loan seen from the point of view of one participant. */
export interface LoanOverview {
  loan: Loan;
  item: Item;
  side: LoanSide;
  /** The other participant: the owner for a borrower, the borrower for an owner. */
  counterpart: UserSummary;
  /** Handover still ahead that both parties agreed on (UC4): the pickup, or the return of a running loan. */
  agreedHandover: HandoverProposalMessage | null;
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
