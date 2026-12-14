import type { IsoDate, IsoDateTime } from './common.ts';
import type { LoanOverview } from './loan.ts';
import type { UserSummary } from './user.ts';

/** Time of day in 24-hour format `HH:MM`. */
export type TimeOfDay = string;

/**
 * Event recorded by the system in the conversation of a loan.
 * The server stores only the event; the UI turns it into a Czech sentence.
 */
export type SystemEvent =
  | { type: 'REQUEST_SENT'; from: IsoDate; to: IsoDate }
  | { type: 'REQUEST_APPROVED' }
  | { type: 'REQUEST_REJECTED' }
  | { type: 'CANCELLED_BY_BORROWER' }
  | { type: 'HANDOVER_AGREED'; date: IsoDate; time: TimeOfDay; place: string }
  | { type: 'HANDOVER_CONFIRMED'; deposit: number; defectNote: string }
  | { type: 'HANDOVER_CANCELLED' }
  | { type: 'ITEM_RETURNED'; deposit: number };

export type HandoverProposalStatus = 'PROPOSED' | 'CONFIRMED' | 'SUPERSEDED';

export type PhotoPurpose = 'CHAT' | 'HANDOVER_CONDITION';

interface MessageBase {
  id: string;
  loanId: string;
  createdAt: IsoDateTime;
}

export interface TextMessage extends MessageBase {
  kind: 'TEXT';
  authorId: string;
  text: string;
}

export interface PhotoMessage extends MessageBase {
  kind: 'PHOTO';
  authorId: string;
  /** Downscaled image as a data URL (a file URL once the real API exists). */
  imageUrl: string;
  caption: string;
  purpose: PhotoPurpose;
}

export interface SystemMessage extends MessageBase {
  kind: 'SYSTEM';
  event: SystemEvent;
}

/** Proposed day, time and place of a handover; the other party confirms it (UC4). */
export interface HandoverProposalMessage extends MessageBase {
  kind: 'HANDOVER_PROPOSAL';
  authorId: string;
  date: IsoDate;
  time: TimeOfDay;
  place: string;
  status: HandoverProposalStatus;
}

export type ChatMessage = TextMessage | PhotoMessage | SystemMessage | HandoverProposalMessage;

/** One conversation per loan, shown in the thread list. */
export interface ConversationSummary {
  overview: LoanOverview;
  lastMessage: ChatMessage | null;
}

export interface Conversation {
  overview: LoanOverview;
  messages: ChatMessage[];
  /** Borrower and owner – the only people who can read the conversation. */
  participants: UserSummary[];
  /** Id of a proposal the current user may confirm, `null` when there is none. */
  confirmableProposalId: string | null;
}

export interface HandoverProposalInput {
  date: IsoDate;
  time: TimeOfDay;
  place: string;
}

export interface PhotoMessageInput {
  imageUrl: string;
  caption: string;
}
