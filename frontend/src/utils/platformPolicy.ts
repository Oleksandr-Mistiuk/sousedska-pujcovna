import type { AccountBlockKind } from '../types/platform.ts';
import { isValidEmail, normalizeEmail } from './registrationPolicy.ts';

/* Platform settings of the global administrator; shared by the forms and the server. */

export const MAX_BLOCK_REASON_LENGTH = 200;

function isOctet(part: string): boolean {
  return /^\d{1,3}$/.test(part) && Number(part) <= 255 && String(Number(part)) === part;
}

/** IPv4 range in CIDR notation, e.g. `10.0.0.0/24`; a single address is `/32`. */
export function isValidIpv4Range(value: string): boolean {
  const [address = '', prefix, ...rest] = value.trim().split('/');
  if (rest.length > 0 || prefix === undefined || !/^\d{1,2}$/.test(prefix) || Number(prefix) > 32) return false;
  const parts = address.split('.');
  return parts.length === 4 && parts.every(isOctet);
}

export function normalizeBlockValue(kind: AccountBlockKind, value: string): string {
  return kind === 'EMAIL' ? normalizeEmail(value) : value.trim();
}

export function isValidBlockValue(kind: AccountBlockKind, value: string): boolean {
  return kind === 'EMAIL' ? isValidEmail(value) : isValidIpv4Range(value);
}
