export interface NavigationCounts {
  /** Loan requests and extension requests waiting for the owner (UC3, UC6). */
  pendingLoanRequests: number;
  /** Handovers the owner has to confirm and disputes the borrower has to respond to (UC5, UC9). */
  loansNeedingAction: number;
  /** Disputes assigned to the local administrator (UC10). */
  disputesToDecide: number;
  /** Disputes waiting for the global administrator (UC17). */
  escalatedDisputes: number;
  /** Neighbours asking to join and candidacies the local administrator decides (UC15, UC16). */
  communityRequests: number;
  /** Candidacies the global administrator decides for a building without an active local administrator. */
  candidaciesToReview: number;
  /** A local administrator nominated the resident as their deputy (UC15). */
  pendingNominations: number;
}
