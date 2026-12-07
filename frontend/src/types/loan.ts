import type { DateRange, IsoDate, IsoDateTime } from './common.ts';
import type { Item } from './item.ts';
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
