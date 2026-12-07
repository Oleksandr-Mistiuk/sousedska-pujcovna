import { ApiError } from '../services/apiError.ts';
import type { ApiErrorCode } from '../types/api.ts';

/** User-facing (Czech) messages for API error codes. */
const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  NOT_FOUND: 'Požadovaný záznam neexistuje nebo k němu nemáte přístup.',
  FORBIDDEN: 'K této akci nemáte oprávnění.',
  ITEM_UNAVAILABLE: 'Předmět je momentálně pozastaven a nelze si jej rezervovat.',
  DATES_UNAVAILABLE: 'Vybraný termín už není volný. Kalendář byl aktualizován – zvolte prosím jiný termín.',
  DATES_TEMPORARILY_LOCKED:
    'Termín si právě rezervuje jiný soused a je dočasně blokován. Zkuste to prosím za několik minut.',
  MAX_DURATION_EXCEEDED: 'Vybraný termín je delší, než vlastník povoluje.',
  LOCK_EXPIRED:
    'Platnost dočasné rezervace vypršela a termín byl uvolněn pro ostatní sousedy. Vyberte prosím termín znovu.',
  LOAN_CONFLICT: 'Termín koliduje s jinou rezervací – nejprve se se zájemcem domluvte na úpravě termínu.',
  INVALID_STATE: 'Žádost mezitím změnila stav. Seznam byl aktualizován.',
  UNKNOWN: 'Něco se nepovedlo. Zkuste to prosím znovu.',
};

export function getMessageForCode(code: ApiErrorCode): string {
  return ERROR_MESSAGES[code];
}

export function getErrorMessage(error: unknown): string {
  return getMessageForCode(getErrorCode(error));
}

export function getErrorCode(error: unknown): ApiErrorCode {
  return error instanceof ApiError ? error.code : 'UNKNOWN';
}
