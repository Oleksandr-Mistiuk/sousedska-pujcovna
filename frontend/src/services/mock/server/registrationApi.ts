import type { MembershipRequest, MyRegistration, RegistrationBuilding, RegistrationInput } from '../../../types/community.ts';
import type { User } from '../../../types/user.ts';
import {
  findRegistrationIssues,
  fullNameOf,
  normalizeEmail,
  normalizeInviteCode,
} from '../../../utils/registrationPolicy.ts';
import { currentUser } from './access.ts';
import { recordSubjectAudit } from './auditLog.ts';
import { buildingNameOf, flatNumbersOfBuilding, inviteOf, isEmailBlocked } from './community.ts';
import { conflict, forbidden, invalidInput, notFound } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/*
 * UC14 – a new neighbour registers and proves they live in the building: with the invite code from the
 * notice board (verified at once), or by a request the local administrator decides (UC16).
 * The demo has no sign-up of a new account: the newcomer's demo account registers itself.
 */

/** Accounts that may (again) ask to join a building. */
function requireNewcomer(): User {
  const user = currentUser();
  if (user.role === 'GLOBAL_ADMIN') throw forbidden('The global administrator does not join a building');
  if (user.status === 'VERIFIED_RESIDENT' || user.status === 'PENDING_APPROVAL') {
    throw conflict('INVALID_STATE', 'The account already belongs to a building or waits for a decision');
  }
  return user;
}

function latestRequestOf(userId: string): MembershipRequest | null {
  return state.db.memberships.filter((request) => request.userId === userId).at(-1) ?? null;
}

export const registrationApi = {
  /** Public list for the registration form. */
  listRegistrationBuildings(): RegistrationBuilding[] {
    return state.db.buildings.map((building) => ({
      id: building.id,
      name: building.name,
      flatNumbers: flatNumbersOfBuilding(building),
    }));
  },

  getMyRegistration(): MyRegistration {
    const user = currentUser();
    if (user.role === 'GLOBAL_ADMIN') throw notFound();
    const request = latestRequestOf(user.id);
    return { request, buildingName: buildingNameOf(request?.buildingId ?? user.buildingId), email: user.email };
  },

  /**
   * One transaction: the e-mail must be free and not blocked, the flat must exist and a filled-in invite
   * code must be the building's current one – a code replaced by the administrator a moment ago fails.
   */
  register(input: RegistrationInput): MyRegistration {
    const user = requireNewcomer();
    const building = state.db.buildings.find((candidate) => candidate.id === input.buildingId);
    if (!building || findRegistrationIssues(input, flatNumbersOfBuilding(building)).length > 0) {
      throw invalidInput('Registration is incomplete or invalid');
    }
    const email = normalizeEmail(input.email);
    if (isEmailBlocked(email)) throw forbidden('The e-mail address is blocked', 'ACCOUNT_BLOCKED');
    if (state.db.users.some((other) => other.id !== user.id && other.email === email)) {
      throw conflict('EMAIL_TAKEN', 'Another account uses the e-mail address');
    }
    const hasCode = input.inviteCode.trim() !== '';
    if (hasCode && normalizeInviteCode(input.inviteCode) !== normalizeInviteCode(inviteOf(building.id).code)) {
      throw invalidInput('The invite code is not valid', 'INVALID_INVITE_CODE');
    }

    const now = nowIso();
    Object.assign(user, {
      fullName: fullNameOf(input),
      email,
      buildingId: building.id,
      flatNumber: input.flatNumber,
      role: 'RESIDENT',
      status: hasCode ? 'VERIFIED_RESIDENT' : 'PENDING_APPROVAL',
    } satisfies Partial<User>);
    state.db.memberships.push({
      id: nextId('membership'),
      userId: user.id,
      buildingId: building.id,
      flatNumber: input.flatNumber,
      method: hasCode ? 'INVITE_CODE' : 'ADMIN_APPROVAL',
      status: hasCode ? 'APPROVED' : 'PENDING',
      createdAt: now,
      decidedAt: hasCode ? now : null,
      decidedById: null,
      rejectionReason: '',
      version: 1,
    });
    if (hasCode) {
      recordSubjectAudit(
        'MEMBER_VERIFIED_BY_CODE',
        { buildingId: building.id, subjectId: user.id, subjectLabel: user.fullName },
        user.id,
      );
    }
    return registrationApi.getMyRegistration();
  },
};
