import type {
  ExtensionOption,
  ExtensionRequestInput,
  HandoverConfirmationInput,
  Loan,
  LoanVersionInput,
  MyLoans,
  ReturnConfirmationInput,
} from '../types/loan.ts';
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

/**
 * API: POST /api/loans/:loanId/return  body: ReturnConfirmationInput – owner only (UC7).
 * A return with a problem goes through `reportProblem` in disputeService instead.
 */
export function confirmReturn(loanId: string, input: ReturnConfirmationInput): Promise<Loan> {
  return mockRequest(() => mockServer.confirmReturn(loanId, input));
}

/** API: GET /api/loans/:loanId/extension-options – borrower only (UC6). */
export function getExtensionOptions(loanId: string): Promise<ExtensionOption[]> {
  return mockRequest(() => mockServer.getExtensionOptions(loanId));
}

/**
 * API: POST /api/loans/:loanId/extension  body: ExtensionRequestInput – borrower only (UC6).
 * Fails with 409 DATES_UNAVAILABLE / DATES_TEMPORARILY_LOCKED when the extra days are taken.
 */
export function requestExtension(loanId: string, input: ExtensionRequestInput): Promise<Loan> {
  return mockRequest(() => mockServer.requestExtension(loanId, input));
}

/** API: POST /api/loans/:loanId/extension/approve  body: { expectedVersion } – owner; 409 LOAN_CONFLICT. */
export function approveExtension(loanId: string, input: LoanVersionInput): Promise<Loan> {
  return mockRequest(() => mockServer.approveExtension(loanId, input));
}

/** API: POST /api/loans/:loanId/extension/reject  body: { expectedVersion } – owner only. */
export function rejectExtension(loanId: string, input: LoanVersionInput): Promise<Loan> {
  return mockRequest(() => mockServer.rejectExtension(loanId, input));
}
