import type { Item } from '../../../types/item.ts';
import type { Loan, LoanSide } from '../../../types/loan.ts';
import type { User, UserSummary } from '../../../types/user.ts';
import { conflict, forbidden, notFound } from './serverErrors.ts';
import { state } from './serverState.ts';

/** Verified member of a building – the only kind of account that can lend and borrow. */
export type Resident = User & { buildingId: string };

export function findUser(userId: string): User {
  const user = state.db.users.find((candidate) => candidate.id === userId);
  if (!user) throw notFound();
  return user;
}

export function currentUser(): User {
  return findUser(state.currentUserId);
}

export function toSummary(user: User): UserSummary {
  const { id, fullName, flatNumber, rating, completedLoans, onTimeReturnRate } = user;
  return { id, fullName, flatNumber, rating, completedLoans, onTimeReturnRate };
}

/** Guard of every resident endpoint: newcomers and the global administrator are refused. */
export function requireResident(): Resident {
  const user = currentUser();
  if (user.role === 'GLOBAL_ADMIN') throw forbidden('Residents only');
  const { buildingId } = user;
  if (user.status !== 'VERIFIED_RESIDENT' || buildingId === null) {
    throw forbidden('Account is not verified', 'ACCOUNT_NOT_VERIFIED');
  }
  return { ...user, buildingId };
}

/** Items are visible only to residents of the same building. */
export function findVisibleItem(itemId: string): Item {
  const resident = requireResident();
  const item = state.db.items.find((candidate) => candidate.id === itemId);
  if (item?.buildingId !== resident.buildingId) throw notFound();
  return item;
}

export function ownedItemIds(userId: string): Set<string> {
  return new Set(state.db.items.filter((item) => item.ownerId === userId).map((item) => item.id));
}

export interface ParticipantLoan {
  loan: Loan;
  item: Item;
  side: LoanSide;
}

/** A loan is visible only to its borrower and the owner of the item; others get 404 (privacy). */
export function findParticipantLoan(loanId: string): ParticipantLoan {
  const resident = requireResident();
  const loan = state.db.loans.find((candidate) => candidate.id === loanId);
  if (!loan) throw notFound();
  const item = findVisibleItem(loan.itemId);
  if (item.ownerId === resident.id) return { loan, item, side: 'OWNER' };
  if (loan.borrowerId === resident.id) return { loan, item, side: 'BORROWER' };
  throw notFound();
}

export function requireSide(participant: ParticipantLoan, side: LoanSide): void {
  if (participant.side !== side) {
    throw forbidden(side === 'OWNER' ? 'Only the owner can do this' : 'Only the borrower can do this');
  }
}

/**
 * Optimistic versioning: a change is accepted only when it is based on the current version.
 * Two tabs acting on the same loan cannot silently overwrite each other's decision.
 */
export function assertVersion(loan: Loan, expectedVersion: number): void {
  if (loan.version !== expectedVersion) {
    throw conflict('STALE_VERSION', `Loan ${loan.id} changed (version ${String(loan.version)})`);
  }
}

/** Every change of a loan goes through here, so the version always moves forward. */
export function touchLoan(loan: Loan, changes: Partial<Omit<Loan, 'id' | 'version'>>): Loan {
  Object.assign(loan, changes);
  loan.version += 1;
  return loan;
}
