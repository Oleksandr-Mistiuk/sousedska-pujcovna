import type { Loan, LoanRequestsOverview } from '../types/loan.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/** API: GET /api/owner/loan-requests */
export function getLoanRequestsOverview(): Promise<LoanRequestsOverview> {
  return mockRequest(() => mockServer.getLoanRequestsOverview());
}

/** API: POST /api/loans/:loanId/approve – fails with 409 on a blocking conflict. */
export function approveLoanRequest(loanId: string): Promise<Loan> {
  return mockRequest(() => mockServer.approveLoanRequest(loanId));
}

/** API: POST /api/loans/:loanId/reject */
export function rejectLoanRequest(loanId: string): Promise<Loan> {
  return mockRequest(() => mockServer.rejectLoanRequest(loanId));
}
