import type { Loan, LoanRequestsOverview, LoanVersionInput } from '../types/loan.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/** API: GET /api/owner/loan-requests */
export function getLoanRequestsOverview(): Promise<LoanRequestsOverview> {
  return mockRequest(() => mockServer.getLoanRequestsOverview());
}

/**
 * API: POST /api/loans/:loanId/approve  body: { expectedVersion }
 * Fails with 409 LOAN_CONFLICT on a blocking conflict and 409 STALE_VERSION when the loan changed meanwhile.
 */
export function approveLoanRequest(loanId: string, input: LoanVersionInput): Promise<Loan> {
  return mockRequest(() => mockServer.approveLoanRequest(loanId, input));
}

/** API: POST /api/loans/:loanId/reject  body: { expectedVersion } */
export function rejectLoanRequest(loanId: string, input: LoanVersionInput): Promise<Loan> {
  return mockRequest(() => mockServer.rejectLoanRequest(loanId, input));
}
