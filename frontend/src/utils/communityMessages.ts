import type {
  CandidacyCriterion,
  CandidacyStatus,
  GlobalReviewReason,
  MembershipStatus,
} from '../types/community.ts';
import { CANDIDACY_REVIEW_DAYS, MAX_LOCAL_ADMINS, MIN_COMPLETED_LOANS_FOR_ADMIN, MIN_RATING_FOR_ADMIN } from './adminPolicy.ts';
import type { ErrorMessageOverrides } from './errorMessages.ts';
import { formatRating } from './format.ts';
import { MIN_PASSWORD_LENGTH, type RegistrationField } from './registrationPolicy.ts';

/* Czech texts of the registration (UC14), the administrator role (UC15) and the community of a building (UC16). */

export const REGISTRATION_FIELD_ERRORS: Record<RegistrationField, string> = {
  firstName: 'Vyplňte jméno.',
  lastName: 'Vyplňte příjmení.',
  email: 'Zadejte platný e-mail, např. jana@seznam.cz.',
  password: `Heslo musí mít alespoň ${String(MIN_PASSWORD_LENGTH)} znaků.`,
  hasConsented: 'Bez souhlasu s pravidly komunity se registrovat nelze.',
  buildingId: 'Vyberte dům.',
  flatNumber: 'Vyberte číslo bytu.',
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  PENDING: 'Čeká na schválení',
  APPROVED: 'Ověřeno',
  REJECTED: 'Zamítnuto',
};

export const CANDIDACY_STATUS_LABELS: Record<CandidacyStatus, string> = {
  PENDING: 'Čeká na rozhodnutí',
  APPROVED: 'Schváleno',
  REJECTED: 'Zamítnuto',
  CANCELLED: 'Zrušeno',
};

export const GLOBAL_REVIEW_REASON_TEXTS: Record<GlobalReviewReason, string> = {
  NO_LOCAL_ADMIN: 'Dům nemá lokálního správce',
  LOCAL_ADMIN_INACTIVE: `Správce nerozhodl do ${String(CANDIDACY_REVIEW_DAYS)} dnů`,
};

/** One line of the candidacy conditions in the profile, with the resident's own value. */
export function describeCriterion(criterion: CandidacyCriterion): string {
  const actual = criterion.actual;
  switch (criterion.kind) {
    case 'VERIFIED':
      return 'Plně ověřený profil souseda';
    case 'COMPLETED_LOANS':
      return `Alespoň ${String(MIN_COMPLETED_LOANS_FOR_ADMIN)} dokončené výpůjčky (máte ${String(actual ?? 0)})`;
    case 'RATING':
      return `Průměrné hodnocení alespoň ${formatRating(MIN_RATING_FOR_ADMIN)} (máte ${actual === null ? '–' : formatRating(actual)})`;
    case 'NO_LOST_DISPUTES':
      return actual ? `Žádný spor rozhodnutý ve váš neprospěch (máte ${String(actual)})` : 'Žádný spor rozhodnutý ve váš neprospěch';
    case 'ADMIN_CAPACITY':
      return `Volné místo mezi správci domu (${String(actual ?? 0)} z ${String(MAX_LOCAL_ADMINS)})`;
  }
}

export const communityToasts = {
  membershipApproved: (name: string) => `${name} je ověřeným sousedem a má přístup ke katalogu.`,
  membershipRejected: (name: string) => `Žádost (${name}) zamítnuta. Soused uvidí důvod a může požádat znovu.`,
  inviteCodeRegenerated: 'Nový domovní kód platí. Starý kód už ověření neumožní – vyměňte ho i na nástěnce.',
  nominated: (name: string) => `${name} dostal(a) výzvu k přijetí role správce.`,
  deactivated: (name: string) => `Účet (${name}) deaktivován, nabídky pozastaveny.`,
  candidacyApproved: (name: string) => `${name} je novým lokálním správcem domu.`,
  candidacyRejected: (name: string) => `Kandidatura (${name}) zamítnuta.`,
  candidacySubmitted: 'Kandidatura odeslána. Rozhodne o ní stávající správce domu.',
  nominationAccepted: 'Jste lokálním správcem domu. Správa domu je v levém menu.',
  nominationDeclined: 'Jmenování jste odmítli.',
  registeredWithCode: 'Vítejte v komunitě! Účet je ověřený a katalog domu je vám k dispozici.',
} as const;

/** Refusals of the server worded for the community screens. */
export const COMMUNITY_ERROR_OVERRIDES: ErrorMessageOverrides = {
  STALE_VERSION: 'Záznam mezitím vyřídil nebo změnil jiný správce. Načetli jsme aktuální stav.',
  INVALID_STATE: 'Žádost už byla vyřízena nebo soused mezitím změnil stav. Údaje byly aktualizovány.',
  NOT_FOUND: 'Záznam mezitím zmizel nebo už nepatří k vašemu domu. Seznam byl aktualizován.',
};
