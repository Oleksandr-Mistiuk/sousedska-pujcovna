import type { IsoDate } from '../../../types/common.ts';
import { todayIso } from '../../../utils/date.ts';
import { createSeedDatabase, DEFAULT_DEMO_USER_ID, type MockDatabase } from '../mockData.ts';
import { loadServerState, loadSignedInUserId, saveServerState, saveSignedInUserId } from '../mockPersistence.ts';

/**
 * Mutable state of the browser-side mock server, shared by all API modules.
 * Every request runs against the latest persisted state (see `handleMockRequest` in requestCycle.ts).
 */
interface ServerState {
  seededOn: IsoDate;
  db: MockDatabase;
  idSequence: number;
  currentUserId: string;
}

const INITIAL_ID_SEQUENCE = 200;

export const state: ServerState = {
  seededOn: todayIso(),
  db: createSeedDatabase(todayIso(), new Date()),
  idSequence: INITIAL_ID_SEQUENCE,
  currentUserId: DEFAULT_DEMO_USER_ID,
};

/** Restores the seed data relative to today. */
export function seedState(): void {
  state.seededOn = todayIso();
  state.db = createSeedDatabase(state.seededOn, new Date());
  state.idSequence = INITIAL_ID_SEQUENCE;
}

/** Picks up changes made by other tabs; seed data from a previous day is replaced. */
export function loadState(): void {
  const stored = loadServerState();
  if (stored?.seededOn === todayIso()) {
    state.seededOn = stored.seededOn;
    state.db = stored.db;
    state.idSequence = stored.idSequence;
  } else if (state.seededOn !== todayIso()) {
    seedState();
  }
  const storedUserId = loadSignedInUserId();
  if (storedUserId && state.db.users.some((user) => user.id === storedUserId)) state.currentUserId = storedUserId;
}

export function saveState(): void {
  saveServerState({ seededOn: state.seededOn, db: state.db, idSequence: state.idSequence });
  saveSignedInUserId(state.currentUserId);
}

export function nextId(prefix: string): string {
  state.idSequence += 1;
  return `${prefix}-${String(state.idSequence)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
