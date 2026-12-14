import type { IsoDate } from '../types/common.ts';
import type {
  DecisionLevel,
  Dispute,
  DisputeEvidence,
  DisputeStatus,
  EscalationReason,
  ProblemKind,
} from '../types/dispute.ts';
import type { Loan } from '../types/loan.ts';
import { dateOfTimestamp } from './date.ts';
import { LOCAL_DECISION_DEADLINE_HOURS } from './disputePolicy.ts';
import { formatCzk } from './format.ts';

/* Czech texts of damage reports and arbitration (UC9, UC10). */

export const PROBLEM_KIND_LABELS: Record<ProblemKind, string> = {
  DAMAGE: 'Poškození předmětu',
  MISSING_PART: 'Chybějící součást balení',
  LATE_RETURN: 'Nevrácení v termínu',
};

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  OPEN: 'Čeká na vyjádření stran',
  IN_REVIEW_LOCAL: 'Řeší lokální správce',
  ESCALATED_GLOBAL: 'Eskalováno – globální úroveň',
  RESOLVED: 'Vyřešeno',
  DISMISSED: 'Nárok zamítnut',
};

export const ESCALATION_REASON_TEXTS: Record<EscalationReason, string> = {
  CONFLICT_OF_INTEREST: 'střet zájmů – správce domu je účastníkem sporu a dům nemá dalšího nezávislého správce',
  NO_LOCAL_ADMIN: 'dům nemá aktivního lokálního správce',
  APPEAL: 'odvolání účastníka proti rozhodnutí lokálního správce',
  LOCAL_ADMIN_INACTIVE: `lokální správce nerozhodl do ${String(LOCAL_DECISION_DEADLINE_HOURS)} h od přiřazení`,
};

export const DECISION_LEVEL_LABELS: Record<DecisionLevel, string> = {
  AGREEMENT: 'dohoda stran',
  LOCAL: 'správce domu',
  GLOBAL: 'globální administrátor',
};

export const disputeToasts = {
  assigned: (arbiterName: string) => `Spor předán správci ${arbiterName}.`,
  escalated: 'Spor převzal globální administrátor platformy.',
} as const;

/** Caption of a photo in the case file; photos without a description are labelled by their origin. */
export function evidenceCaption(evidence: DisputeEvidence, index: number): string {
  if (evidence.caption) return evidence.caption;
  return evidence.stage === 'APPEAL' ? 'Doplněno v odvolání' : `Fotografie ${String(index + 1)}`;
}

/** "Vlastníkovi 800 Kč, vypůjčiteli 1 200 Kč" */
export function describeSplit(ownerAmount: number, deposit: number): string {
  return `vlastníkovi ${formatCzk(ownerAmount)}, vypůjčiteli ${formatCzk(deposit - ownerAmount)}`;
}

export interface TimelineEntry {
  date: IsoDate;
  text: string;
}

/** Chronology of the loan and the dispute for the case file of the arbiter. */
export function buildDisputeTimeline(loan: Loan, dispute: Dispute, arbiterName: string | null): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  const add = (timestamp: string | null, text: string) => {
    if (timestamp !== null) entries.push({ date: timestamp.length > 10 ? dateOfTimestamp(timestamp) : timestamp, text });
  };
  add(loan.handedOverAt, `Předmět předán, kauce ${formatCzk(dispute.deposit)} převzata`);
  // The agreed deadline only matters when the item did not come back before it.
  const returnedOn = loan.returnedAt === null ? null : dateOfTimestamp(loan.returnedAt);
  if (returnedOn === null || returnedOn >= loan.to) add(loan.to, 'Sjednaný termín vrácení');
  add(loan.returnedAt, 'Předmět vrácen vlastníkovi');
  add(dispute.createdAt, `Nahlášen problém: ${PROBLEM_KIND_LABELS[dispute.kind]} · nárok ${formatCzk(dispute.claimAmount)}`);
  if (arbiterName !== null) add(dispute.assignedAt, `Spor přiřazen správci domu (${arbiterName})`);
  const previous = dispute.appealedResolution;
  if (previous) add(previous.decidedAt, `Rozhodnutí správce: ${describeSplit(previous.ownerAmount, dispute.deposit)}`);
  if (dispute.escalation) add(dispute.escalation.at, `Eskalace: ${ESCALATION_REASON_TEXTS[dispute.escalation.reason]}`);
  const { resolution } = dispute;
  if (resolution) {
    add(
      resolution.decidedAt,
      `Rozhodnutí (${DECISION_LEVEL_LABELS[resolution.level]}): ${describeSplit(resolution.ownerAmount, dispute.deposit)}`,
    );
  }
  // A stable sort keeps the logical order of events on the same day.
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

/** "Spor č. 1" – short reference to a dispute. */
export function disputeReference(disputeId: string): string {
  return `Spor č. ${disputeId.split('-').at(-1) ?? disputeId}`;
}
