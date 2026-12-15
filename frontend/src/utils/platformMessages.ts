import type { AuditEntry, AuditAction } from '../types/audit.ts';
import type { AccountBlockKind } from '../types/platform.ts';
import { disputeReference } from './disputeMessages.ts';
import type { ErrorMessageOverrides } from './errorMessages.ts';

/* Czech texts of the screens of the global administrator. */

export const BLOCK_KIND_LABELS: Record<AccountBlockKind, string> = {
  EMAIL: 'E-mail',
  IP_RANGE: 'Rozsah IP',
};

const AUDIT_ACTION_TEXTS: Record<AuditAction, string> = {
  DISPUTE_OPENED: 'Nahlášení problému – otevřen spor',
  DISPUTE_ASSIGNED: 'Spor přidělen lokálnímu arbitrovi',
  DISPUTE_ESCALATED: 'Spor eskalován na globální úroveň',
  DISPUTE_SETTLED_BY_AGREEMENT: 'Spor uzavřen dohodou stran',
  DISPUTE_DECIDED: 'Rozhodnutí o kauci',
  DISPUTE_APPEALED: 'Odvolání proti rozhodnutí',
  CATEGORY_CREATED: 'Nová kategorie',
  CATEGORY_DELETED: 'Smazaná kategorie',
  HOUSE_RULES_PUBLISHED: 'Publikována pravidla domu',
  OFFER_HIDDEN: 'Nabídka skryta z katalogu',
  OFFER_RESTORED: 'Nabídka vrácena do katalogu',
  MEMBER_VERIFIED_BY_CODE: 'Soused ověřen domovním kódem',
  MEMBERSHIP_APPROVED: 'Schválen nový soused',
  MEMBERSHIP_REJECTED: 'Zamítnut vstup do komunity',
  INVITE_CODE_REGENERATED: 'Vygenerován nový domovní kód',
  RESIDENT_DEACTIVATED: 'Deaktivován účet (odstěhování)',
  CANDIDACY_SUBMITTED: 'Kandidatura na správce',
  ADMIN_NOMINATED: 'Jmenování zástupcem správce',
  CANDIDACY_APPROVED: 'Schválena kandidatura na správce',
  CANDIDACY_REJECTED: 'Zamítnuta kandidatura na správce',
  NOMINATION_ACCEPTED: 'Přijata role správce',
  NOMINATION_DECLINED: 'Odmítnuta role správce',
  ACCOUNT_BLOCKED: 'Zablokován e-mail nebo rozsah IP',
  ACCOUNT_UNBLOCKED: 'Zrušena blokace',
  GLOBAL_CATEGORY_CREATED: 'Nová globální kategorie',
  GLOBAL_CATEGORY_DELETED: 'Odebrána globální kategorie',
};

/** "Schválen nový soused · Lenka Benešová" or "Rozhodnutí o kauci · SP-0001". */
export function describeAuditEntry(entry: AuditEntry): string {
  const subject = 'disputeId' in entry ? disputeReference(entry.disputeId) : entry.subjectLabel;
  return `${AUDIT_ACTION_TEXTS[entry.action]} · ${subject}`;
}

export const platformToasts = {
  categoryCreated: (name: string) => `Globální kategorie „${name}“ přidána. Správci domů ji uvidí v nabídce.`,
  categoryDeleted: (name: string) => `Globální kategorie „${name}“ odebrána. Kategorie domů zůstávají beze změny.`,
  blocked: (value: string) => `${value} je zablokováno na celé platformě.`,
  unblocked: (value: string) => `Blokace ${value} zrušena.`,
} as const;

export const PLATFORM_ERROR_OVERRIDES: ErrorMessageOverrides = {
  CATEGORY_EXISTS: 'Globální kategorie s tímto názvem už existuje.',
  NOT_FOUND: 'Záznam mezitím odstranil jiný administrátor. Seznam byl aktualizován.',
};
