import type { DepositStatus, ExtensionBlock, LoanConflict, LoanStatus } from '../types/loan.ts';
import { formatDate, formatShortDate } from './date.ts';
import { formatCzk, formatDayCount } from './format.ts';

/** Czech description of a conflict between a loan request and another reservation. */
export function describeConflict(conflict: LoanConflict): string {
  const borrower = conflict.borrowerName ?? 'jiný soused';
  switch (conflict.kind) {
    case 'OWNER_BLOCK':
      return `Termín se překrývá s vaším vlastním použitím (${formatShortDate(conflict.from)} – ${formatShortDate(conflict.to)}).`;
    case 'APPROVED_LOAN':
      return `Termín koliduje se schválenou výpůjčkou (${borrower}).`;
    case 'PENDING_LOAN':
      return `Na stejný termín čeká i žádost od ${borrower}. Schválením jedné z nich se druhá stane kolizní.`;
    case 'PENDING_EXTENSION':
      return `Na tyto dny žádá ${borrower} o prodloužení své výpůjčky. Schválením jedné z žádostí se druhá stane kolizní.`;
  }
}

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  PENDING: 'Čeká na schválení',
  APPROVED: 'Schváleno',
  ACTIVE: 'Vypůjčeno',
  RETURNED: 'Vráceno',
  REJECTED: 'Zamítnuto',
  CANCELLED: 'Stornováno',
  OVERDUE: 'Po termínu',
  DISPUTE: 'Spor',
  RESOLVED: 'Vyřešeno',
};

export const DEPOSIT_STATUS_LABELS: Record<DepositStatus, string> = {
  NOT_REQUIRED: 'bez kauce',
  AWAITING: 'čeká na předání',
  HELD: 'převzata vlastníkem',
  RETURNED: 'vrácena',
  DISPUTED: 'sporná – zadržena',
  SETTLED: 'vypořádána',
  VOIDED: 'zrušena',
};

/** Toasts of the loan life cycle (UC3–UC5). */
export const loanToasts = {
  requestCancelled: 'Žádost zrušena, termín byl uvolněn.',
  loanCancelled: 'Výpůjčka stornována, termín byl uvolněn.',
  handoverConfirmed: 'Výpůjčka zahájena – stav „Vypůjčeno“.',
  handoverCancelled: 'Výpůjčka stornována bez finančních nároků.',
  proposalSent: 'Návrh předání odeslán.',
  proposalConfirmed: 'Termín předání potvrzen oběma stranami.',
  extensionRequested: 'Žádost o prodloužení odeslána vlastníkovi.',
  extensionApproved: 'Prodloužení schváleno, kalendář a poplatek aktualizovány.',
  extensionRejected: 'Prodloužení zamítnuto, platí původní termín vrácení.',
  returnConfirmed: 'Výpůjčka ukončena – stav „Vráceno“.',
  problemReported: 'Hlášení odesláno, vypůjčitel byl vyzván k vyjádření. Stav „Spor“.',
  reviewHidden: 'Děkujeme za hodnocení. Zobrazí se, až ohodnotí i protistrana.',
  reviewPublished: 'Obě strany hodnotily – hodnocení byla zveřejněna.',
  claimAccepted: 'Dohoda zaznamenána, kauce vypořádána.',
  appealSent: 'Odvolání odesláno globálnímu administrátorovi.',
  disputeDecided: 'Rozhodnutí vydáno, spor je uzavřen.',
  disputeDecidedFinally: 'Konečné rozhodnutí vydáno. Spor je uzavřen a odvolat se nelze.',
} as const;

/** Why a day cannot be chosen as the new return date (UC6). */
export const EXTENSION_BLOCK_LABELS: Record<ExtensionBlock, string> = {
  OWNER_BLOCK: 'vlastní použití majitele',
  BOOKED: 'obsazeno jiným zájemcem',
  TEMPORARILY_LOCKED: 'právě si ho rezervuje jiný soused',
  BEHIND_BLOCKED: 'za obsazeným termínem',
  MAX_DURATION: 'překračuje maximální délku výpůjčky',
};

/** "Pátek 18. 12. 2026 · celkem 5 dní, 500 Kč" – one option of the extension dialog. */
export function describeExtensionOption(dateLabel: string, totalDays: number, totalFee: number, block: ExtensionBlock | null): string {
  if (block) return `${dateLabel} – ${EXTENSION_BLOCK_LABELS[block]}`;
  const fee = totalFee > 0 ? formatCzk(totalFee) : 'zdarma';
  return `${dateLabel} · celkem ${formatDayCount(totalDays)}, ${fee}`;
}

/** Validation of the return checklist before the request is sent (UC7). */
export function returnChecklistError(hasDeposit: boolean): string {
  return hasDeposit ? 'Potvrďte bezvadný stav i vrácení kauce.' : 'Potvrďte bezvadný stav předmětu.';
}

/** "Mělo být vráceno 13. 12. 2026 · 1 den po termínu" for an overdue loan. */
export function describeOverdue(returnDate: string, daysLate: number): string {
  return `Mělo být vráceno ${formatDate(returnDate)} · ${formatDayCount(daysLate)} po termínu`;
}

/** Validation of the handover checklist before the request is sent (UC5). */
export function handoverChecklistError(hasDeposit: boolean): string {
  return hasDeposit ? 'Potvrďte kontrolu stavu i převzetí kauce.' : 'Potvrďte kontrolu stavu předmětu.';
}

/** "Vrátit do 15. 12. 2026 · zbývají 2 dny" for a running loan. */
export function describeReturnDeadline(returnDate: string, daysLeft: number): string {
  const remaining = daysLeft <= 0 ? 'dnes' : `zbývá ${formatDayCount(daysLeft)}`;
  return `Vrátit do ${formatDate(returnDate)} · ${remaining}`;
}
