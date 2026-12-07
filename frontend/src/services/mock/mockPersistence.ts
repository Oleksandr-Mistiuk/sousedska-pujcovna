import type { IsoDate } from '../../types/common.ts';
import type { MockDatabase } from './mockData.ts';

/**
 * Browser persistence of the mock server.
 * Data lives in localStorage (shared by all tabs, so two tabs can act as two
 * competing users); the signed-in demo user lives in sessionStorage (per tab).
 */

const DATABASE_KEY = 'sousedska-pujcovna:mock-database:v1';
const USER_KEY = 'sousedska-pujcovna:mock-user';

export interface MockServerState {
  seededOn: IsoDate;
  idSequence: number;
  db: MockDatabase;
}

function getStorage(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window[kind];
  } catch {
    return null;
  }
}

function isMockServerState(value: unknown): value is MockServerState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'seededOn' in value &&
    'idSequence' in value &&
    'db' in value &&
    typeof value.seededOn === 'string' &&
    typeof value.idSequence === 'number'
  );
}

export function loadServerState(): MockServerState | null {
  const raw = getStorage('localStorage')?.getItem(DATABASE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isMockServerState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveServerState(state: MockServerState): void {
  getStorage('localStorage')?.setItem(DATABASE_KEY, JSON.stringify(state));
}

export function loadSignedInUserId(): string | null {
  return getStorage('sessionStorage')?.getItem(USER_KEY) ?? null;
}

export function saveSignedInUserId(userId: string): void {
  getStorage('sessionStorage')?.setItem(USER_KEY, userId);
}
