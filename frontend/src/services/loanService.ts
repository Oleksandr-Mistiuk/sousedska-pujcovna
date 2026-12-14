import type { HandoverConfirmationInput, Loan, LoanVersionInput, MyLoans } from '../types/loan.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/*
 * Loans of the signed-in user and their life cycle after approval.
 * Every state change sends `expectedVersion`; the server answers 409 STALE_VERSION when the loan changed meanwhile.
 */

/** API: GET /api/me/loans */
export function getMyLoans(): Promise<MyLoans> {
  return mockRequest(() => mockServer.getMyLoans());
}

/** API: POST /api/loans/:loanId/cancel  body: { expectedVersion } – borrower only. */
export function cancelLoan(loanId: string, input: LoanVersionInput): Promise<Loan> {
  return mockRequest(() => mockServer.cancelLoan(loanId, input));
}

/**
 * API: POST /api/loans/:loanId/handover  body: HandoverConfirmationInput – owner only (UC5).
 * Fails with 409 ITEM_STILL_LENT while the previous borrower has not returned the item.
 */
export function confirmHandover(loanId: string, input: HandoverConfirmationInput): Promise<Loan> {
  return mockRequest(() => mockServer.confirmHandover(loanId, input));
}

/** API: POST /api/loans/:loanId/handover/cancel  body: { expectedVersion } – owner only. */
export function cancelHandover(loanId: string, input: LoanVersionInput): Promise<Loan> {
  return mockRequest(() => mockServer.cancelHandover(loanId, input));
}
