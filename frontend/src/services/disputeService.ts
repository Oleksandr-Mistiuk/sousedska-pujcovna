import type {
  AppealInput,
  ArbitrationInput,
  DisputeDecisionInput,
  DisputeDetail,
  DisputeListEntry,
  DisputeSummary,
  DisputeVersionInput,
  ProblemReportInput,
} from '../types/dispute.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/*
 * Disputes about the deposit (UC9, UC10). Every change sends the version of the dispute
 * (or of the loan, when reporting); the server answers 409 STALE_VERSION when it changed meanwhile.
 */

/** API: POST /api/loans/:loanId/problem  body: ProblemReportInput – owner of a running loan (UC9). */
export function reportProblem(loanId: string, input: ProblemReportInput): Promise<DisputeSummary> {
  return mockRequest(() => mockServer.reportProblem(loanId, input));
}

/** API: POST /api/disputes/:disputeId/accept  body: { expectedVersion } – borrower agrees with the claim. */
export function acceptClaim(disputeId: string, input: DisputeVersionInput): Promise<DisputeSummary> {
  return mockRequest(() => mockServer.acceptClaim(disputeId, input));
}

/** API: POST /api/disputes/:disputeId/arbitration  body: ArbitrationInput – either party. */
export function submitToArbitration(disputeId: string, input: ArbitrationInput): Promise<DisputeSummary> {
  return mockRequest(() => mockServer.submitToArbitration(disputeId, input));
}

/** API: POST /api/disputes/:disputeId/appeal  body: AppealInput – 409 APPEAL_WINDOW_CLOSED. */
export function appealDecision(disputeId: string, input: AppealInput): Promise<DisputeSummary> {
  return mockRequest(() => mockServer.appealDecision(disputeId, input));
}

/** API: GET /api/building/disputes – local administrator (UC10). */
export function listBuildingDisputes(): Promise<DisputeListEntry[]> {
  return mockRequest(() => mockServer.listBuildingDisputes());
}

/** API: GET /api/admin/disputes – global administrator (UC17). */
export function listEscalatedDisputes(): Promise<DisputeListEntry[]> {
  return mockRequest(() => mockServer.listEscalatedDisputes());
}

/** API: GET /api/disputes/:disputeId – arbiter only; 403 CONFLICT_OF_INTEREST for a party. */
export function getDisputeDetail(disputeId: string): Promise<DisputeDetail> {
  return mockRequest(() => mockServer.getDisputeDetail(disputeId));
}

/**
 * API: POST /api/disputes/:disputeId/decision  body: DisputeDecisionInput – the assigned local arbiter,
 * or the global administrator for an escalated dispute (final, UC17); 409 STALE_VERSION.
 */
export function decideDispute(disputeId: string, input: DisputeDecisionInput): Promise<DisputeDetail> {
  return mockRequest(() => mockServer.decideDispute(disputeId, input));
}
