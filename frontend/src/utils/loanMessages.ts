import type { DepositStatus, LoanConflict, LoanStatus } from '../types/loan.ts';
import { formatDate, formatShortDate } from './date.ts';
import { formatDayCount } from './format.ts';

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
};

export const DEPOSIT_STATUS_LABELS: Record<DepositStatus, string> = {
  NOT_REQUIRED: 'bez kauce',
  AWAITING: 'čeká na předání',
  HELD: 'převzata vlastníkem',
  RETURNED: 'vrácena',
  DISPUTED: 'sporná – zadržena',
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
} as const;

/** Validation of the handover checklist before the request is sent (UC5). */
export function handoverChecklistError(hasDeposit: boolean): string {
  return hasDeposit ? 'Potvrďte kontrolu stavu i převzetí kauce.' : 'Potvrďte kontrolu stavu předmětu.';
}

/** "Vrátit do 15. 12. 2026 · zbývají 2 dny" for a running loan. */
export function describeReturnDeadline(returnDate: string, daysLeft: number): string {
  const remaining = daysLeft <= 0 ? 'dnes' : `zbývá ${formatDayCount(daysLeft)}`;
  return `Vrátit do ${formatDate(returnDate)} · ${remaining}`;
}
