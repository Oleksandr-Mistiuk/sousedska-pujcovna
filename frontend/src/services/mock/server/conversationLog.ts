import type { ChatMessage, HandoverProposalMessage, SystemEvent } from '../../../types/message.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* Writes to and reads from the per-loan conversations (UC4). */

/** Identity and time stamp of a new message; the caller adds the content. */
export function newMessageMeta(loanId: string): { id: string; loanId: string; createdAt: string } {
  return { id: nextId('msg'), loanId, createdAt: nowIso() };
}

export function storeMessage<TMessage extends ChatMessage>(message: TMessage): TMessage {
  state.db.messages.push(message);
  return message;
}

/** Records a state change of the loan in its conversation, so both parties see the history. */
export function recordSystemEvent(loanId: string, event: SystemEvent): void {
  storeMessage({ kind: 'SYSTEM', ...newMessageMeta(loanId), event });
}

export function messagesOfLoan(loanId: string): ChatMessage[] {
  return state.db.messages.filter((message) => message.loanId === loanId);
}

export function handoverProposalsOfLoan(loanId: string): HandoverProposalMessage[] {
  return messagesOfLoan(loanId).filter((message) => message.kind === 'HANDOVER_PROPOSAL');
}

/** The most recently confirmed handover proposal. */
export function agreedHandoverOf(loanId: string): HandoverProposalMessage | null {
  const confirmed = handoverProposalsOfLoan(loanId).filter((proposal) => proposal.status === 'CONFIRMED');
  return confirmed.at(-1) ?? null;
}
