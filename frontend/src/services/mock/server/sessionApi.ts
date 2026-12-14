import type { NavigationCounts } from '../../../types/navigation.ts';
import type { Building, DemoUser, User } from '../../../types/user.ts';
import { isVerifiedResident } from '../../../utils/access.ts';
import { DEMO_USERS } from '../mockData.ts';
import { currentUser, findUser, ownedItemIds } from './access.ts';
import { activeLocks } from './availability.ts';
import { seedState, state } from './serverState.ts';

const NO_COUNTS: NavigationCounts = { pendingLoanRequests: 0, awaitingHandover: 0 };

export const sessionApi = {
  getCurrentUser(): User {
    return currentUser();
  },

  /** `null` for accounts without a building (global administrator, unregistered newcomer). */
  getBuilding(): Building | null {
    const { buildingId } = currentUser();
    return state.db.buildings.find((candidate) => candidate.id === buildingId) ?? null;
  },

  listDemoUsers(): DemoUser[] {
    return DEMO_USERS.map(({ id, persona }) => {
      const { fullName, flatNumber, status } = findUser(id);
      return { id, fullName, flatNumber, status, persona };
    });
  },

  signIn(userId: string): User {
    state.currentUserId = findUser(userId).id;
    return currentUser();
  },

  /** Restores the seed data (demo helper). */
  resetDemoData(): void {
    seedState();
  },

  /** Signing out releases all temporary locks held by the user. */
  signOut(): void {
    state.db.locks = activeLocks().filter((lock) => lock.userId !== state.currentUserId);
  },

  getNavigationCounts(): NavigationCounts {
    const user = currentUser();
    if (!isVerifiedResident(user)) return NO_COUNTS;

    const ownItems = ownedItemIds(user.id);
    const ownedLoans = state.db.loans.filter((loan) => ownItems.has(loan.itemId));
    return {
      pendingLoanRequests: ownedLoans.filter((loan) => loan.status === 'PENDING').length,
      awaitingHandover: ownedLoans.filter((loan) => loan.status === 'APPROVED').length,
    };
  },
};
