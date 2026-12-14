export interface NavigationCounts {
  pendingLoanRequests: number;
  /** Approved loans of the owner waiting for the handover (UC5). */
  awaitingHandover: number;
}
