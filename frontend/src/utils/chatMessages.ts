import type { ChatMessage, HandoverProposalStatus, SystemEvent } from '../types/message.ts';
import { formatDateRange, formatShortDate } from './date.ts';
import { formatCzk } from './format.ts';

/** Czech sentence for an event the system recorded in a loan conversation. */
export function describeSystemEvent(event: SystemEvent): string {
  switch (event.type) {
    case 'REQUEST_SENT':
      return `Žádost o výpůjčku odeslána · ${formatDateRange(event)}`;
    case 'REQUEST_APPROVED':
      return 'Žádost schválena vlastníkem · domluvte si předání';
    case 'REQUEST_REJECTED':
      return 'Žádost zamítnuta vlastníkem · termín byl uvolněn';
    case 'CANCELLED_BY_BORROWER':
      return 'Výpůjčka stornována vypůjčitelem · termín uvolněn';
    case 'HANDOVER_AGREED':
      return `Termín předání potvrzen · ${formatShortDate(event.date)} v ${event.time}, ${event.place}`;
    case 'HANDOVER_CONFIRMED': {
      const deposit = event.deposit > 0 ? ` · kauce převzata (${formatCzk(event.deposit)})` : '';
      const defect = event.defectNote ? ` · zaznamenaná vada: ${event.defectNote}` : '';
      return `Předání proběhlo${deposit}${defect}`;
    }
    case 'HANDOVER_CANCELLED':
      return 'Výpůjčka stornována při předání · kauce se nepředává';
    case 'ITEM_RETURNED':
      return event.deposit > 0 ? 'Předmět vrácen · kauce vrácena v plné výši' : 'Předmět vrácen';
  }
}

export const PROPOSAL_STATUS_LABELS: Record<HandoverProposalStatus, string> = {
  PROPOSED: 'Navrženo',
  CONFIRMED: 'Potvrzeno',
  SUPERSEDED: 'Nahrazeno',
};

/** Caption of a photo documenting the condition of the item at handover. */
export function handoverPhotoCaption(note: string): string {
  return `Výchozí stav: ${note || 'drobná vada'}`;
}

/** One-line preview of the last message in the thread list. */
export function previewMessage(message: ChatMessage | null): string {
  if (!message) return 'Zatím bez zpráv';
  switch (message.kind) {
    case 'TEXT':
      return message.text;
    case 'PHOTO':
      return 'Fotografie';
    case 'HANDOVER_PROPOSAL':
      return 'Návrh předání';
    case 'SYSTEM':
      return describeSystemEvent(message.event);
  }
}
