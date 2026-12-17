import { useCallback, useState } from 'react';
import {
  confirmHandoverProposal,
  getConversation,
  getConversations,
  proposeHandover,
  sendPhotoMessage,
  sendTextMessage,
} from '../services/messageService.ts';
import type { HandoverProposalInput } from '../types/message.ts';
import { CONVERSATION_POLL_INTERVAL_MS } from '../utils/conversationPolicy.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { loanToasts } from '../utils/loanMessages.ts';
import { useAsyncData } from './useAsyncData.ts';
import { usePolling } from './usePolling.ts';
import { useToast } from './useToast.ts';

/** Thread list of the messages page, refreshed periodically. */
export function useConversationList() {
  const list = useAsyncData(getConversations);
  usePolling(list.reload, CONVERSATION_POLL_INTERVAL_MS);
  return list;
}

/**
 * One loan conversation (UC4): messages, photos and handover proposals.
 * Polls the server, so messages of the other party appear without a reload.
 * Every write reloads the conversation and notifies `onChanged` (e.g. to refresh the thread list).
 */
export function useConversation(loanId: string, onChanged: () => void) {
  const load = useCallback(() => getConversation(loanId), [loanId]);
  const conversation = useAsyncData(load);
  usePolling(conversation.reload, CONVERSATION_POLL_INTERVAL_MS);
  const { showToast } = useToast();
  const [isSending, setIsSending] = useState(false);

  const perform = async (request: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
    setIsSending(true);
    try {
      await request();
      if (successMessage) showToast(successMessage, 'success');
      return true;
    } catch (error: unknown) {
      showToast(getErrorMessage(error), 'danger');
      return false;
    } finally {
      setIsSending(false);
      conversation.reload();
      onChanged();
    }
  };

  return {
    conversation: conversation.data,
    error: conversation.error,
    isSending,
    reload: conversation.reload,
    sendText: (text: string) => perform(() => sendTextMessage(loanId, text)),
    sendPhoto: (imageUrl: string) => perform(() => sendPhotoMessage(loanId, { imageUrl, caption: '' })),
    proposeHandover: (input: HandoverProposalInput) =>
      perform(() => proposeHandover(loanId, input), loanToasts.proposalSent),
    confirmProposal: (proposalId: string) =>
      perform(() => confirmHandoverProposal(loanId, proposalId), loanToasts.proposalConfirmed),
  };
}

export type ConversationController = ReturnType<typeof useConversation>;
