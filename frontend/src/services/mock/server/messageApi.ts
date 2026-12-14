import type {
  ChatMessage,
  Conversation,
  ConversationSummary,
  HandoverProposalInput,
  HandoverProposalMessage,
  PhotoMessageInput,
} from '../../../types/message.ts';
import type { LoanAction } from '../../../types/loan.ts';
import { MAX_MESSAGE_LENGTH } from '../../../utils/conversationPolicy.ts';
import { todayIso } from '../../../utils/date.ts';
import { isValidTimeOfDay, isWithinQuietHours, MAX_HANDOVER_PLACE_LENGTH } from '../../../utils/handoverPolicy.ts';
import { MAX_PHOTO_CAPTION_LENGTH } from '../../../utils/uploadPolicy.ts';
import {
  findParticipantLoan,
  findUser,
  ownedItemIds,
  requireResident,
  toSummary,
  type ParticipantLoan,
} from './access.ts';
import {
  handoverProposalsOfLoan,
  messagesOfLoan,
  newMessageMeta,
  recordSystemEvent,
  storeMessage,
} from './conversationLog.ts';
import { requireImageDataUrl, requireText } from './inputValidation.ts';
import { availableLoanActions, toLoanOverview } from './loanViews.ts';
import { conflict, forbidden, invalidInput, notFound } from './serverErrors.ts';
import { state } from './serverState.ts';

/* UC4 – conversation of a loan and agreeing on the handover. */

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function requireAction(participant: ParticipantLoan, action: LoanAction): void {
  if (availableLoanActions(participant.loan, participant.side).includes(action)) return;
  if (action === 'SEND_MESSAGE') throw conflict('CONVERSATION_CLOSED', 'The conversation of this loan is closed');
  throw conflict('INVALID_STATE', `Action ${action} is not allowed in state ${participant.loan.status}`);
}

/** A proposal of the other party that is still open, if the loan allows agreeing on a handover. */
function confirmableProposal(participant: ParticipantLoan): HandoverProposalMessage | null {
  if (!availableLoanActions(participant.loan, participant.side).includes('PROPOSE_HANDOVER')) return null;
  return (
    handoverProposalsOfLoan(participant.loan.id).find(
      (proposal) => proposal.status === 'PROPOSED' && proposal.authorId !== state.currentUserId,
    ) ?? null
  );
}

function lastMessageTime(summary: ConversationSummary): string {
  return summary.lastMessage?.createdAt ?? summary.overview.loan.createdAt;
}

export const messageApi = {
  /** Conversations of all loans the user takes part in, the most recently active first. */
  listConversations(): ConversationSummary[] {
    const resident = requireResident();
    const ownItems = ownedItemIds(resident.id);
    return state.db.loans
      .filter((loan) => loan.borrowerId === resident.id || ownItems.has(loan.itemId))
      .map((loan) => {
        const { item, side } = findParticipantLoan(loan.id);
        return { overview: toLoanOverview(loan, item, side), lastMessage: messagesOfLoan(loan.id).at(-1) ?? null };
      })
      .sort((a, b) => lastMessageTime(b).localeCompare(lastMessageTime(a)));
  },

  /** Only the borrower and the owner can read a conversation (privacy). */
  getConversation(loanId: string): Conversation {
    const participant = findParticipantLoan(loanId);
    const { loan, item, side } = participant;
    return {
      overview: toLoanOverview(loan, item, side),
      messages: messagesOfLoan(loan.id),
      participants: [findUser(loan.borrowerId), findUser(item.ownerId)].map(toSummary),
      confirmableProposalId: confirmableProposal(participant)?.id ?? null,
    };
  },

  sendTextMessage(loanId: string, text: string): ChatMessage {
    const participant = findParticipantLoan(loanId);
    requireAction(participant, 'SEND_MESSAGE');
    return storeMessage({
      kind: 'TEXT',
      ...newMessageMeta(loanId),
      authorId: state.currentUserId,
      text: requireText(text, MAX_MESSAGE_LENGTH, true),
    });
  },

  sendPhotoMessage(loanId: string, input: PhotoMessageInput): ChatMessage {
    const participant = findParticipantLoan(loanId);
    requireAction(participant, 'SEND_MESSAGE');
    return storeMessage({
      kind: 'PHOTO',
      ...newMessageMeta(loanId),
      authorId: state.currentUserId,
      imageUrl: requireImageDataUrl(input.imageUrl),
      caption: requireText(input.caption, MAX_PHOTO_CAPTION_LENGTH, false),
      purpose: 'CHAT',
    });
  },

  /** A new proposal replaces every earlier proposal that is still waiting for an answer. */
  proposeHandover(loanId: string, input: HandoverProposalInput): HandoverProposalMessage {
    const participant = findParticipantLoan(loanId);
    requireAction(participant, 'PROPOSE_HANDOVER');
    if (!ISO_DATE_PATTERN.test(input.date) || input.date < todayIso()) throw invalidInput('Invalid handover day');
    if (!isValidTimeOfDay(input.time)) throw invalidInput('Invalid handover time');
    if (isWithinQuietHours(input.time)) throw invalidInput('Handover during quiet hours', 'QUIET_HOURS');
    const place = requireText(input.place, MAX_HANDOVER_PLACE_LENGTH, true);

    for (const earlier of handoverProposalsOfLoan(loanId)) {
      if (earlier.status === 'PROPOSED') earlier.status = 'SUPERSEDED';
    }
    return storeMessage<HandoverProposalMessage>({
      kind: 'HANDOVER_PROPOSAL',
      ...newMessageMeta(loanId),
      authorId: state.currentUserId,
      date: input.date,
      time: input.time,
      place,
      status: 'PROPOSED',
    });
  },

  /**
   * The other party accepts a proposal. The status check runs in the same request as the write,
   * so a proposal superseded a moment ago by a newer one can never be confirmed.
   */
  confirmHandoverProposal(loanId: string, proposalId: string): HandoverProposalMessage {
    const participant = findParticipantLoan(loanId);
    requireAction(participant, 'PROPOSE_HANDOVER');
    const proposal = handoverProposalsOfLoan(loanId).find((candidate) => candidate.id === proposalId);
    if (!proposal) throw notFound();
    if (proposal.authorId === state.currentUserId) throw forbidden('A proposal is confirmed by the other party');
    if (proposal.status !== 'PROPOSED') throw conflict('PROPOSAL_OUTDATED', 'Proposal is no longer open');

    proposal.status = 'CONFIRMED';
    const { date, time, place } = proposal;
    recordSystemEvent(loanId, { type: 'HANDOVER_AGREED', date, time, place });
    return proposal;
  },
};
