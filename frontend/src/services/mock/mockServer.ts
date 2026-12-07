import type { DayAvailability, ItemAvailability, ReservationLock } from '../../types/availability.ts';
import type { DateRange, IsoDate } from '../../types/common.ts';
import type { CatalogFilters, CatalogItem, Category, Item } from '../../types/item.ts';
import type {
  CreateLoanRequestInput,
  Loan,
  LoanConflict,
  LoanRequest,
  LoanRequestsOverview,
  LoanStatus,
  ResolvedLoanRequest,
} from '../../types/loan.ts';
import type { NavigationCounts } from '../../types/navigation.ts';
import type { Building, User, UserSummary } from '../../types/user.ts';
import { countDays, dateOfTimestamp, eachDayOfRange, isWithinRange, rangesOverlap, todayIso } from '../../utils/date.ts';
import { LOCK_TTL_MS } from '../../utils/reservationPolicy.ts';
import { ApiError } from '../apiError.ts';
import { createSeedDatabase, DEMO_USER_IDS, type MockDatabase } from './mockData.ts';
import { loadServerState, loadSignedInUserId, saveServerState, saveSignedInUserId } from './mockPersistence.ts';

/**
 * Browser-side simulation of the future backend.
 *
 * It implements the same rules the real API will enforce (TTL locks, conflict
 * detection, state transitions) so the UI can be built against realistic
 * behaviour. In the real backend these checks run inside a DB transaction.
 */


/** Loan states that occupy the item's calendar. */
const CALENDAR_BLOCKING_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED', 'ACTIVE', 'DISPUTE', 'OVERDUE'];
/** Loan states that are compared against a request during approval. */
const APPROVAL_RELEVANT_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED', 'ACTIVE'];
const RUNNING_STATUSES: readonly LoanStatus[] = ['ACTIVE', 'OVERDUE'];

const INITIAL_ID_SEQUENCE = 200;

let seededOn: IsoDate = todayIso();
let db: MockDatabase = createSeedDatabase(seededOn, new Date());
let idSequence = INITIAL_ID_SEQUENCE;
let currentUserId: string = DEMO_USER_IDS[0];

function seed(): void {
  seededOn = todayIso();
  db = createSeedDatabase(seededOn, new Date());
  idSequence = INITIAL_ID_SEQUENCE;
}

/** Picks up changes made by other tabs; seed data from a previous day is replaced. */
function loadState(): void {
  const stored = loadServerState();
  if (stored?.seededOn === todayIso()) {
    ({ seededOn, db, idSequence } = stored);
  } else if (seededOn !== todayIso()) {
    seed();
  }
  const storedUserId = loadSignedInUserId();
  if (storedUserId && db.users.some((user) => user.id === storedUserId)) currentUserId = storedUserId;
}

function saveState(): void {
  saveServerState({ seededOn, db, idSequence });
  saveSignedInUserId(currentUserId);
}

/** Runs one request against the latest persisted state and stores the result (a "transaction"). */
export function handleMockRequest<TResponse>(handler: () => TResponse): TResponse {
  loadState();
  try {
    return handler();
  } finally {
    saveState();
  }
}

function nextId(prefix: string): string {
  idSequence += 1;
  return `${prefix}-${String(idSequence)}`;
}

function notFound(): ApiError {
  return new ApiError(404, 'NOT_FOUND', 'Resource not found');
}

function findUser(userId: string): User {
  const user = db.users.find((candidate) => candidate.id === userId);
  if (!user) throw notFound();
  return user;
}

function currentUser(): User {
  return findUser(currentUserId);
}

function toSummary(user: User): UserSummary {
  const { id, fullName, flatNumber, rating, completedLoans, onTimeReturnRate } = user;
  return { id, fullName, flatNumber, rating, completedLoans, onTimeReturnRate };
}

/** Items are visible only to residents of the same building. */
function findVisibleItem(itemId: string): Item {
  const item = db.items.find((candidate) => candidate.id === itemId);
  if (item?.buildingId !== currentUser().buildingId) throw notFound();
  return item;
}

function findOwnedLoan(loanId: string): { loan: Loan; item: Item } {
  const loan = db.loans.find((candidate) => candidate.id === loanId);
  if (!loan) throw notFound();
  const item = findVisibleItem(loan.itemId);
  if (item.ownerId !== currentUserId) throw new ApiError(403, 'FORBIDDEN', 'Only the owner can decide');
  return { loan, item };
}

function activeLocks(): ReservationLock[] {
  const now = Date.now();
  db.locks = db.locks.filter((lock) => Date.parse(lock.expiresAt) > now);
  return db.locks;
}

function runningLoan(item: Item, today: IsoDate): Loan | undefined {
  return db.loans.find(
    (loan) => loan.itemId === item.id && RUNNING_STATUSES.includes(loan.status) && loan.from <= today,
  );
}

function dayAvailability(item: Item, date: IsoDate, userId: string, today: IsoDate): DayAvailability {
  if (date < today) return 'past';
  if (item.ownerBlocks.some((block) => isWithinRange(date, block))) return 'ownerBlocked';

  const loan = db.loans.find(
    (candidate) =>
      candidate.itemId === item.id &&
      CALENDAR_BLOCKING_STATUSES.includes(candidate.status) &&
      isWithinRange(date, candidate),
  );
  if (loan) return loan.borrowerId === userId ? 'reservedByMe' : 'booked';

  const foreignLock = activeLocks().some(
    (lock) => lock.itemId === item.id && lock.userId !== userId && isWithinRange(date, lock),
  );
  return foreignLock ? 'temporarilyLocked' : 'free';
}

function toCatalogItem(item: Item, today: IsoDate): CatalogItem {
  return {
    item,
    owner: toSummary(findUser(item.ownerId)),
    borrowedUntil: runningLoan(item, today)?.to ?? null,
    isOwnedByCurrentUser: item.ownerId === currentUserId,
  };
}

/** Removes diacritics and case so "vrtacka" matches "Vrtačka". */
function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

function findConflicts(loan: Loan, item: Item): LoanConflict[] {
  const ownerConflicts: LoanConflict[] = item.ownerBlocks
    .filter((block) => rangesOverlap(loan, block))
    .map((block) => ({ ...block, kind: 'OWNER_BLOCK', isBlocking: true, borrowerName: null }));

  const loanConflicts: LoanConflict[] = db.loans
    .filter(
      (other) =>
        other.id !== loan.id &&
        other.itemId === loan.itemId &&
        APPROVAL_RELEVANT_STATUSES.includes(other.status) &&
        rangesOverlap(loan, other),
    )
    .map((other) => {
      const isPending = other.status === 'PENDING';
      return {
        from: other.from,
        to: other.to,
        kind: isPending ? 'PENDING_LOAN' : 'APPROVED_LOAN',
        isBlocking: !isPending,
        borrowerName: findUser(other.borrowerId).fullName,
      };
    });

  return [...ownerConflicts, ...loanConflicts];
}

function ownedLoansWhere(predicate: (loan: Loan) => boolean): { loan: Loan; item: Item }[] {
  return db.loans
    .filter(predicate)
    .map((loan) => ({ loan, item: findVisibleItem(loan.itemId) }))
    .filter(({ item }) => item.ownerId === currentUserId);
}

export const mockServer = {
  /* ---------- session ---------- */

  getCurrentUser(): User {
    return currentUser();
  },

  getBuilding(): Building {
    const building = db.buildings.find((candidate) => candidate.id === currentUser().buildingId);
    if (!building) throw notFound();
    return building;
  },

  listDemoUsers(): UserSummary[] {
    return DEMO_USER_IDS.map((id) => toSummary(findUser(id)));
  },

  signIn(userId: string): User {
    currentUserId = findUser(userId).id;
    return currentUser();
  },

  /** Restores the seed data (demo helper). */
  resetDemoData(): void {
    seed();
  },

  /** Signing out releases all temporary locks held by the user. */
  signOut(): void {
    db.locks = activeLocks().filter((lock) => lock.userId !== currentUserId);
  },

  getNavigationCounts(): NavigationCounts {
    return { pendingLoanRequests: ownedLoansWhere((loan) => loan.status === 'PENDING').length };
  },

  /* ---------- catalog (UC1) ---------- */

  listCategories(): Category[] {
    return db.categories;
  },

  listCatalog(filters: CatalogFilters): CatalogItem[] {
    const today = todayIso();
    const query = normalizeForSearch(filters.query.trim());

    const results = db.items
      .filter((item) => item.buildingId === currentUser().buildingId && item.status === 'ACTIVE')
      .filter((item) => filters.categoryId === null || item.category.id === filters.categoryId)
      .filter(
        (item) =>
          query === '' ||
          normalizeForSearch(`${item.title} ${item.category.name} ${item.description}`).includes(query),
      )
      .map((item) => toCatalogItem(item, today))
      .filter((entry) => !filters.onlyAvailableNow || entry.borrowedUntil === null);

    const comparators: Record<CatalogFilters['sort'], (a: CatalogItem, b: CatalogItem) => number> = {
      newest: (a, b) => b.item.createdAt.localeCompare(a.item.createdAt),
      cheapest: (a, b) => a.item.dailyFee - b.item.dailyFee || a.item.deposit - b.item.deposit,
      alphabetical: (a, b) => a.item.title.localeCompare(b.item.title, 'cs'),
    };
    return results.sort(comparators[filters.sort]);
  },

  getCatalogItem(itemId: string): CatalogItem {
    return toCatalogItem(findVisibleItem(itemId), todayIso());
  },

  /* ---------- availability and TTL locks (UC2) ---------- */

  getAvailability(itemId: string, range: DateRange): ItemAvailability {
    const item = findVisibleItem(itemId);
    const today = todayIso();
    const days: ItemAvailability['days'] = {};
    for (const date of eachDayOfRange(range)) {
      days[date] = dayAvailability(item, date, currentUserId, today);
    }
    return { itemId, days };
  },

  /**
   * Atomically checks the range and creates a lock.
   * A user holds at most one lock per item; a new lock replaces the previous one.
   */
  acquireLock(itemId: string, range: DateRange): ReservationLock {
    const item = findVisibleItem(itemId);
    if (item.ownerId === currentUserId) throw new ApiError(403, 'FORBIDDEN', 'Owners cannot reserve their own item');
    if (item.status !== 'ACTIVE') throw new ApiError(409, 'ITEM_UNAVAILABLE', 'Item is not available');
    if (range.from > range.to) throw new ApiError(400, 'DATES_UNAVAILABLE', 'Invalid range');
    if (countDays(range) > item.maxLoanDays) {
      throw new ApiError(422, 'MAX_DURATION_EXCEEDED', 'Range exceeds the maximum loan length');
    }

    db.locks = activeLocks().filter((lock) => !(lock.itemId === itemId && lock.userId === currentUserId));

    const today = todayIso();
    const states = eachDayOfRange(range).map((date) => dayAvailability(item, date, currentUserId, today));
    if (states.includes('temporarilyLocked')) {
      throw new ApiError(409, 'DATES_TEMPORARILY_LOCKED', 'Range is locked by another user');
    }
    if (states.some((state) => state !== 'free')) {
      throw new ApiError(409, 'DATES_UNAVAILABLE', 'Range is not available');
    }

    const lock: ReservationLock = {
      id: nextId('lock'),
      itemId,
      userId: currentUserId,
      from: range.from,
      to: range.to,
      expiresAt: new Date(Date.now() + LOCK_TTL_MS).toISOString(),
    };
    db.locks.push(lock);
    return lock;
  },

  /** Idempotent: releasing an unknown or expired lock is not an error. */
  releaseLock(lockId: string): void {
    db.locks = activeLocks().filter((lock) => !(lock.id === lockId && lock.userId === currentUserId));
  },

  /** Development helper that makes a lock expire immediately (demonstrates the TTL). */
  expireLock(lockId: string): ReservationLock {
    const lock = activeLocks().find((candidate) => candidate.id === lockId && candidate.userId === currentUserId);
    if (!lock) throw new ApiError(410, 'LOCK_EXPIRED', 'Lock has already expired');
    lock.expiresAt = new Date().toISOString();
    return lock;
  },

  createLoanRequest(input: CreateLoanRequestInput): Loan {
    const lock = activeLocks().find((candidate) => candidate.id === input.lockId);
    if (!lock) throw new ApiError(410, 'LOCK_EXPIRED', 'Lock has expired');
    if (lock.userId !== currentUserId) throw new ApiError(403, 'FORBIDDEN', 'Lock belongs to another user');

    const item = findVisibleItem(lock.itemId);
    const loan: Loan = {
      id: nextId('loan'),
      itemId: item.id,
      borrowerId: currentUserId,
      status: 'PENDING',
      from: lock.from,
      to: lock.to,
      totalFee: item.dailyFee * countDays(lock),
      deposit: item.deposit,
      depositStatus: item.deposit > 0 ? 'AWAITING' : 'NOT_REQUIRED',
      note: input.note.trim(),
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    db.loans.push(loan);
    db.locks = db.locks.filter((candidate) => candidate.id !== lock.id);
    return loan;
  },

  /* ---------- owner decisions (UC3) ---------- */

  getLoanRequestsOverview(): LoanRequestsOverview {
    const today = todayIso();

    const pending: LoanRequest[] = ownedLoansWhere((loan) => loan.status === 'PENDING')
      .sort((a, b) => a.loan.from.localeCompare(b.loan.from))
      .map(({ loan, item }) => ({
        loan,
        item,
        borrower: toSummary(findUser(loan.borrowerId)),
        conflicts: findConflicts(loan, item),
      }));

    const resolvedToday: ResolvedLoanRequest[] = ownedLoansWhere(
      (loan) =>
        loan.decidedAt !== null &&
        dateOfTimestamp(loan.decidedAt) === today &&
        ['APPROVED', 'REJECTED'].includes(loan.status),
    )
      .map(({ loan, item }) => ({
        loanId: loan.id,
        itemTitle: item.title,
        borrowerName: findUser(loan.borrowerId).fullName,
        decision: loan.status === 'APPROVED' ? ('APPROVED' as const) : ('REJECTED' as const),
        decidedAt: loan.decidedAt ?? '',
      }))
      .sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));

    return { pending, resolvedToday };
  },

  approveLoanRequest(loanId: string): Loan {
    const { loan, item } = findOwnedLoan(loanId);
    if (loan.status !== 'PENDING') throw new ApiError(409, 'INVALID_STATE', 'Request is no longer pending');
    if (findConflicts(loan, item).some((conflict) => conflict.isBlocking)) {
      throw new ApiError(409, 'LOAN_CONFLICT', 'Request conflicts with another reservation');
    }
    loan.status = 'APPROVED';
    loan.decidedAt = new Date().toISOString();
    return loan;
  },

  rejectLoanRequest(loanId: string): Loan {
    const { loan } = findOwnedLoan(loanId);
    if (loan.status !== 'PENDING') throw new ApiError(409, 'INVALID_STATE', 'Request is no longer pending');
    loan.status = 'REJECTED';
    loan.depositStatus = 'VOIDED';
    loan.decidedAt = new Date().toISOString();
    return loan;
  },
};
