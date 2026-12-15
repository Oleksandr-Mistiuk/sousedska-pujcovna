import type { NavigationCounts } from '../../../types/navigation.ts';
import type { Building, DemoUser, User } from '../../../types/user.ts';
import { isVerifiedResident } from '../../../utils/access.ts';
import { DEMO_USERS } from '../mockData.ts';
import { currentUser, findUser, ownedItemIds } from './access.ts';
import { activeLocks, pendingExtensionDays } from './availability.ts';
import { pendingCandidacyOf, toBuilding, toCandidacyEntry } from './community.ts';
import { seedState, state } from './serverState.ts';

/** Neighbours waiting to join and applications for the administrator role in the building. */
function communityRequestsOf(buildingId: string | null): number {
  const isHere = (record: { buildingId: string; status: string }) =>
    record.buildingId === buildingId && record.status === 'PENDING';
  return (
    state.db.memberships.filter(isHere).length +
    state.db.candidacies.filter((candidacy) => isHere(candidacy) && candidacy.origin === 'APPLICATION').length
  );
}

const NO_COUNTS: NavigationCounts = {
  pendingLoanRequests: 0,
  loansNeedingAction: 0,
  disputesToDecide: 0,
  escalatedDisputes: 0,
  communityRequests: 0,
  candidaciesToReview: 0,
  pendingNominations: 0,
};

export const sessionApi = {
  getCurrentUser(): User {
    return currentUser();
  },

  /** `null` for accounts without a building (global administrator, unregistered newcomer). */
  getBuilding(): Building | null {
    const { buildingId } = currentUser();
    const building = state.db.buildings.find((candidate) => candidate.id === buildingId);
    return building ? toBuilding(building) : null;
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
    const { disputes } = state.db;
    if (user.role === 'GLOBAL_ADMIN') {
      return {
        ...NO_COUNTS,
        escalatedDisputes: disputes.filter((d) => d.status === 'ESCALATED_GLOBAL').length,
        candidaciesToReview: state.db.candidacies
          .filter((candidacy) => candidacy.status === 'PENDING')
          .filter((candidacy) => toCandidacyEntry(candidacy).globalReason !== null).length,
      };
    }
    if (!isVerifiedResident(user)) return NO_COUNTS;

    const ownItems = ownedItemIds(user.id);
    const ownedLoans = state.db.loans.filter((loan) => ownItems.has(loan.itemId));
    const disputesToRespond = disputes.filter((d) => d.status === 'OPEN' && d.borrowerId === user.id);
    return {
      pendingLoanRequests:
        ownedLoans.filter((loan) => loan.status === 'PENDING').length +
        ownedLoans.filter((loan) => pendingExtensionDays(loan) !== null).length,
      loansNeedingAction: ownedLoans.filter((loan) => loan.status === 'APPROVED').length + disputesToRespond.length,
      disputesToDecide: disputes.filter((d) => d.status === 'IN_REVIEW_LOCAL' && d.arbiterId === user.id).length,
      escalatedDisputes: 0,
      communityRequests: user.role === 'LOCAL_ADMIN' ? communityRequestsOf(user.buildingId) : 0,
      candidaciesToReview: 0,
      pendingNominations: pendingCandidacyOf(user.id)?.origin === 'NOMINATION' ? 1 : 0,
    };
  },
};
