export interface NavigationCounts {
  /** Loan requests and extension requests waiting for the owner (UC3, UC6). */
  pendingLoanRequests: number;
  /** Handovers the owner has to confirm and disputes the borrower has to respond to (UC5, UC9). */
  loansNeedingAction: number;
  /** Disputes assigned to the local administrator (UC10). */
  disputesToDecide: number;
  /** Disputes waiting for the global administrator (UC17). */
  escalatedDisputes: number;
}
