import type {
  ChatMessage,
  Conversation,
  ConversationSummary,
  HandoverProposalInput,
  HandoverProposalMessage,
  PhotoMessageInput,
} from '../types/message.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/* Conversations bound to loans (UC4). Only the borrower and the owner of a loan can access them. */

/** API: GET /api/me/conversations */
export function getConversations(): Promise<ConversationSummary[]> {
  return mockRequest(() => mockServer.listConversations());
}

/** API: GET /api/loans/:loanId/conversation */
export function getConversation(loanId: string): Promise<Conversation> {
  return mockRequest(() => mockServer.getConversation(loanId));
}

/** API: POST /api/loans/:loanId/messages  body: { text } */
export function sendTextMessage(loanId: string, text: string): Promise<ChatMessage> {
  return mockRequest(() => mockServer.sendTextMessage(loanId, text));
}

/** API: POST /api/loans/:loanId/photos  body: { imageUrl, caption } (multipart upload in the real API) */
export function sendPhotoMessage(loanId: string, input: PhotoMessageInput): Promise<ChatMessage> {
  return mockRequest(() => mockServer.sendPhotoMessage(loanId, input));
}

/** API: POST /api/loans/:loanId/handover-proposals – fails with 422 QUIET_HOURS during the night quiet hours. */
export function proposeHandover(loanId: string, input: HandoverProposalInput): Promise<HandoverProposalMessage> {
  return mockRequest(() => mockServer.proposeHandover(loanId, input));
}

/**
 * API: POST /api/loans/:loanId/handover-proposals/:proposalId/confirm
 * Fails with 409 PROPOSAL_OUTDATED when a newer proposal replaced this one.
 */
export function confirmHandoverProposal(loanId: string, proposalId: string): Promise<HandoverProposalMessage> {
  return mockRequest(() => mockServer.confirmHandoverProposal(loanId, proposalId));
}
