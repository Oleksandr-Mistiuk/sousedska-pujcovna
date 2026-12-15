import { ApiError } from '../services/apiError.ts';
import type { ApiErrorCode } from '../types/api.ts';
import { APPEAL_WINDOW_HOURS } from './disputePolicy.ts';
import { QUIET_HOURS_END, QUIET_HOURS_START } from './handoverPolicy.ts';
import { RATING_WINDOW_DAYS } from './ratingPolicy.ts';

/** User-facing (Czech) messages for API error codes. */
const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  NOT_FOUND: 'Požadovaný záznam neexistuje nebo k němu nemáte přístup.',
  FORBIDDEN: 'K této akci nemáte oprávnění.',
  ACCOUNT_NOT_VERIFIED: 'Tuto část aplikace mohou používat jen ověření sousedé.',
  VALIDATION_FAILED: 'Zkontrolujte prosím zadané údaje.',
  ITEM_UNAVAILABLE: 'Předmět teď není v nabídce (vlastník ho pozastavil nebo ho skryl správce) a nelze si jej rezervovat.',
  DATES_UNAVAILABLE: 'Vybraný termín už není volný. Kalendář byl aktualizován – zvolte prosím jiný termín.',
  DATES_TEMPORARILY_LOCKED:
    'Termín si právě rezervuje jiný soused a je dočasně blokován. Zkuste to prosím za několik minut.',
  MAX_DURATION_EXCEEDED: 'Vybraný termín je delší, než vlastník povoluje.',
  LOCK_EXPIRED:
    'Platnost dočasné rezervace vypršela a termín byl uvolněn pro ostatní sousedy. Vyberte prosím termín znovu.',
  LOAN_CONFLICT: 'Termín koliduje s jinou rezervací – nejprve se se zájemcem domluvte na úpravě termínu.',
  INVALID_STATE: 'Výpůjčka mezitím změnila stav. Údaje byly aktualizovány.',
  STALE_VERSION:
    'Výpůjčku mezitím změnil někdo jiný (třeba v jiném okně). Údaje byly aktualizovány – zkontrolujte je a akci případně zopakujte.',
  ITEM_STILL_LENT: 'Předmět ještě nevrátil předchozí vypůjčitel. Předání bude možné až po jeho vrácení.',
  QUIET_HOURS: `Podle pravidel domu předávání neprobíhá v době nočního klidu (${QUIET_HOURS_START}–${QUIET_HOURS_END}).`,
  PROPOSAL_OUTDATED: 'Tento návrh předání už neplatí – mezitím byl nahrazen novějším nebo vyřízen.',
  CONVERSATION_CLOSED: 'Výpůjčka je uzavřená, do konverzace už nelze psát.',
  INVALID_IMAGE: 'Soubor se nepodařilo načíst jako obrázek. Zvolte prosím fotografii.',
  IMAGE_TOO_LARGE: 'Fotografie je příliš velká ani po zmenšení. Zvolte prosím menší snímek.',
  ALREADY_RATED: 'Tuto výpůjčku jste už ohodnotili. Hodnocení nelze měnit.',
  RATING_WINDOW_CLOSED: `Lhůta pro hodnocení (${String(RATING_WINDOW_DAYS)} dní od vrácení) už uplynula.`,
  APPEAL_WINDOW_CLOSED: `Lhůta pro odvolání (${String(APPEAL_WINDOW_HOURS)} h od rozhodnutí) už uplynula. Rozhodnutí je konečné.`,
  CONFLICT_OF_INTEREST: 'Jste účastníkem tohoto sporu, a proto k němu nemáte přístup jako arbitr.',
  HOUSE_RULES_EXCEEDED: 'Kauce nebo délka výpůjčky překračuje limity pravidel domu. Upravte je prosím.',
  CATEGORY_REMOVED: 'Vybranou kategorii mezitím zrušil správce domu. Zvolte prosím jinou.',
  CATEGORY_EXISTS: 'Kategorie s tímto názvem už v domě existuje.',
  CATEGORY_NOT_EMPTY:
    'Kategorii nelze smazat, dokud obsahuje nabídky. Vlastníci je nejprve musí přesunout do jiné kategorie.',
  UNKNOWN: 'Něco se nepovedlo. Zkuste to prosím znovu.',
};

export function getMessageForCode(code: ApiErrorCode): string {
  return ERROR_MESSAGES[code];
}

/** Texts that fit one screen better than the general ones (e.g. "offer" instead of "loan"). */
export type ErrorMessageOverrides = Partial<Record<ApiErrorCode, string>>;

export function getErrorMessage(error: unknown, overrides?: ErrorMessageOverrides): string {
  const code = getErrorCode(error);
  return overrides?.[code] ?? getMessageForCode(code);
}

export function getErrorCode(error: unknown): ApiErrorCode {
  return error instanceof ApiError ? error.code : 'UNKNOWN';
}
