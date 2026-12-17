import type { ChatMessage, HandoverProposalStatus, SystemEvent } from '../types/message.ts';
import { formatDate, formatDateRange, formatShortDate } from './date.ts';
import { DECISION_LEVEL_LABELS, ESCALATION_REASON_TEXTS, PROBLEM_KIND_LABELS } from './disputeMessages.ts';
import { formatCzk, formatDayCount } from './format.ts';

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
    case 'ITEM_RETURNED': {
      const late = event.daysLate > 0 ? ` se zpožděním ${formatDayCount(event.daysLate)}` : '';
      return `Předmět vrácen${late}${event.deposit > 0 ? ' · kauce vrácena v plné výši' : ''}`;
    }
    case 'LOAN_OVERDUE':
      return 'Výpůjčka je po termínu vrácení';
    case 'EXTENSION_REQUESTED':
      return `Žádost o prodloužení do ${formatDate(event.to)}: ${event.reason}`;
    case 'EXTENSION_APPROVED':
      return `Prodloužení schváleno · nový termín vrácení ${formatDate(event.to)} · poplatek ${formatCzk(event.totalFee)}`;
    case 'EXTENSION_REJECTED':
      return 'Prodloužení zamítnuto · platí původní termín vrácení';
    case 'REVIEWS_PUBLISHED':
      return 'Obě strany hodnotily · hodnocení zveřejněna';
    case 'PROBLEM_REPORTED':
      return `Nahlášen problém: ${PROBLEM_KIND_LABELS[event.kind]} · návrh srážky ${formatCzk(event.claimAmount)}`;
    case 'CLAIM_ACCEPTED':
      return `Dohoda stran · vlastníkovi ${formatCzk(event.ownerAmount)}, vypůjčiteli ${formatCzk(event.borrowerAmount)} (vyrovnání mimo aplikaci)`;
    case 'DISPUTE_ASSIGNED':
      return `Spor předán správci domu (${event.arbiterName}) k arbitráži`;
    case 'DISPUTE_ESCALATED':
      return `Spor eskalován na globálního administrátora · ${ESCALATION_REASON_TEXTS[event.reason]}`;
    case 'DISPUTE_DECIDED':
      return `Rozhodnutí (${DECISION_LEVEL_LABELS[event.level]}): vlastníkovi ${formatCzk(event.ownerAmount)}, vypůjčiteli ${formatCzk(event.borrowerAmount)} · vyrovnání provedou sousedé`;
    case 'DISPUTE_APPEALED':
      return 'Podáno odvolání · spor řeší globální administrátor';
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
