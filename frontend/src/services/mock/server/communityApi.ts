import type {
  AdminCandidacy,
  BuildingCommunity,
  CommunityRejectionInput,
  CommunityVersionInput,
  InviteCode,
  MembershipRequest,
  PendingMember,
} from '../../../types/community.ts';
import type { User } from '../../../types/user.ts';
import { MAX_REJECTION_REASON_LENGTH } from '../../../utils/registrationPolicy.ts';
import {
  assertVersion,
  currentUser,
  findUser,
  requireLocalAdmin,
  toSummary,
  touchRecord,
  type Resident,
} from './access.ts';
import { activeLocks } from './availability.ts';
import { recordSubjectAudit } from './auditLog.ts';
import {
  findBuilding,
  findCandidacy,
  hasOpenLoans,
  inviteOf,
  localAdminsOf,
  pendingCandidacyOf,
  promoteToAdmin,
  requireAdminCapacity,
  requireNoPendingCandidacy,
  toCandidacyEntry,
  verifiedResidentsOf,
} from './community.ts';
import { requireText } from './inputValidation.ts';
import { conflict, forbidden, notFound } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/*
 * UC16 – the local administrator verifies new neighbours, keeps the invite code and the list of residents;
 * UC15 – candidacies for the administrator role, decided locally or by the global administrator.
 */

/** Characters of a new invite code without look-alikes (0/O, 1/I). */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_SUFFIX_LENGTH = 4;

function generateInviteCode(street: string): string {
  const random = crypto.getRandomValues(new Uint32Array(CODE_SUFFIX_LENGTH));
  const suffix = Array.from(random, (value) => CODE_ALPHABET.charAt(value % CODE_ALPHABET.length)).join('');
  const prefix = street.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase().replace(/[^A-Z]/g, '');
  return `${prefix}-${suffix}`;
}

function findPendingMembership(requestId: string, input: CommunityVersionInput): { request: MembershipRequest; admin: Resident } {
  const admin = requireLocalAdmin();
  const request = state.db.memberships.find((candidate) => candidate.id === requestId);
  if (request?.buildingId !== admin.buildingId) throw notFound();
  assertVersion(request, input.expectedVersion);
  if (request.status !== 'PENDING') throw conflict('INVALID_STATE', 'The request was already decided');
  return { request, admin };
}

/** A resident of the administrator's own building. */
function findBuildingResident(userId: string, admin: Resident): User {
  const resident = findUser(userId);
  if (resident.buildingId !== admin.buildingId || resident.status !== 'VERIFIED_RESIDENT') throw notFound();
  return resident;
}

/**
 * A local administrator decides applications of their building; the global administrator only those
 * nobody in the building can or did decide in time (no administrator, review period over).
 */
function findDecidableCandidacy(candidacyId: string, input: CommunityVersionInput): { candidacy: AdminCandidacy; decider: User } {
  const decider = currentUser();
  const candidacy = findCandidacy(candidacyId);
  if (decider.role === 'GLOBAL_ADMIN') {
    if (toCandidacyEntry(candidacy).globalReason === null) throw notFound();
  } else {
    const admin = requireLocalAdmin();
    if (candidacy.buildingId !== admin.buildingId || candidacy.origin !== 'APPLICATION') throw notFound();
  }
  assertVersion(candidacy, input.expectedVersion);
  if (candidacy.status !== 'PENDING') throw conflict('INVALID_STATE', 'The candidacy was already decided');
  return { candidacy, decider };
}

export const communityApi = {
  /** Neighbours waiting for verification, the oldest first. */
  listMembershipRequests(): PendingMember[] {
    const admin = requireLocalAdmin();
    return state.db.memberships
      .filter((request) => request.buildingId === admin.buildingId && request.status === 'PENDING')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((request) => {
        const applicant = findUser(request.userId);
        return {
          request,
          fullName: applicant.fullName,
          email: applicant.email,
          isFlatOccupied: verifiedResidentsOf(request.buildingId).some((user) => user.flatNumber === request.flatNumber),
        };
      });
  },

  /** Versioned, so the second of two administrators deciding the same request gets STALE_VERSION. */
  approveMembership(requestId: string, input: CommunityVersionInput): MembershipRequest {
    const { request, admin } = findPendingMembership(requestId, input);
    const applicant = findUser(request.userId);
    if (applicant.status !== 'PENDING_APPROVAL') throw conflict('INVALID_STATE', 'The neighbour no longer waits');
    touchRecord(request, { status: 'APPROVED', decidedAt: nowIso(), decidedById: admin.id });
    applicant.status = 'VERIFIED_RESIDENT';
    recordSubjectAudit(
      'MEMBERSHIP_APPROVED',
      { buildingId: admin.buildingId, subjectId: applicant.id, subjectLabel: applicant.fullName },
      admin.id,
    );
    return request;
  },

  /** The neighbour sees the reason and can ask again. */
  rejectMembership(requestId: string, input: CommunityRejectionInput): MembershipRequest {
    const { request, admin } = findPendingMembership(requestId, input);
    const reason = requireText(input.reason, MAX_REJECTION_REASON_LENGTH, true);
    const applicant = findUser(request.userId);
    touchRecord(request, { status: 'REJECTED', decidedAt: nowIso(), decidedById: admin.id, rejectionReason: reason });
    applicant.status = 'REJECTED';
    recordSubjectAudit(
      'MEMBERSHIP_REJECTED',
      { buildingId: admin.buildingId, subjectId: applicant.id, subjectLabel: applicant.fullName },
      admin.id,
    );
    return request;
  },

  getInviteCode(): InviteCode {
    const { code, version } = inviteOf(requireLocalAdmin().buildingId);
    return { code, version };
  },

  /** The old code stops working at once – e.g. after it leaked outside the building. */
  regenerateInviteCode(input: CommunityVersionInput): InviteCode {
    const admin = requireLocalAdmin();
    const invite = inviteOf(admin.buildingId);
    assertVersion(invite, input.expectedVersion);
    touchRecord(invite, { code: generateInviteCode(findBuilding(admin.buildingId).street) });
    recordSubjectAudit(
      'INVITE_CODE_REGENERATED',
      { buildingId: admin.buildingId, subjectId: admin.buildingId, subjectLabel: findBuilding(admin.buildingId).name },
      admin.id,
    );
    return { code: invite.code, version: invite.version };
  },

  getBuildingCommunity(): BuildingCommunity {
    const admin = requireLocalAdmin();
    const residents = verifiedResidentsOf(admin.buildingId)
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'cs'))
      .map((resident) => ({
        resident: toSummary(resident),
        isAdmin: resident.role === 'LOCAL_ADMIN',
        hasOpenLoans: hasOpenLoans(resident.id),
        pendingCandidacy: pendingCandidacyOf(resident.id),
      }));
    const candidacies = state.db.candidacies
      .filter(
        (candidacy) =>
          candidacy.buildingId === admin.buildingId && candidacy.status === 'PENDING' && candidacy.origin === 'APPLICATION',
      )
      .map(toCandidacyEntry);
    return { residents, candidacies, adminCount: localAdminsOf(admin.buildingId).length };
  },

  /** UC15 – an administrator invites a trusted resident as a deputy; the resident accepts in the profile. */
  nominateAdmin(userId: string): AdminCandidacy {
    const admin = requireLocalAdmin();
    const resident = findBuildingResident(userId, admin);
    if (resident.role !== 'RESIDENT') throw conflict('INVALID_STATE', 'The resident is already an administrator');
    requireNoPendingCandidacy(resident.id);
    requireAdminCapacity(admin.buildingId);
    const candidacy: AdminCandidacy = {
      id: nextId('candidacy'),
      userId: resident.id,
      buildingId: admin.buildingId,
      origin: 'NOMINATION',
      nominatedById: admin.id,
      status: 'PENDING',
      createdAt: nowIso(),
      decidedAt: null,
      decidedById: null,
      rejectionReason: '',
      version: 1,
    };
    state.db.candidacies.push(candidacy);
    recordSubjectAudit(
      'ADMIN_NOMINATED',
      { buildingId: admin.buildingId, subjectId: resident.id, subjectLabel: resident.fullName },
      admin.id,
    );
    return candidacy;
  },

  approveCandidacy(candidacyId: string, input: CommunityVersionInput): AdminCandidacy {
    const { candidacy, decider } = findDecidableCandidacy(candidacyId, input);
    promoteToAdmin(candidacy, decider.id);
    return candidacy;
  },

  rejectCandidacy(candidacyId: string, input: CommunityRejectionInput): AdminCandidacy {
    const { candidacy, decider } = findDecidableCandidacy(candidacyId, input);
    const reason = requireText(input.reason, MAX_REJECTION_REASON_LENGTH, true);
    touchRecord(candidacy, { status: 'REJECTED', decidedAt: nowIso(), decidedById: decider.id, rejectionReason: reason });
    const candidate = findUser(candidacy.userId);
    recordSubjectAudit(
      'CANDIDACY_REJECTED',
      { buildingId: candidacy.buildingId, subjectId: candidate.id, subjectLabel: candidate.fullName },
      decider.id,
    );
    return candidacy;
  },

  /**
   * A resident who moved out loses access. Running loans and requests must be finished first, so
   * nobody is left with an item or a deposit of an inactive account; published offers are paused.
   */
  deactivateResident(userId: string): void {
    const admin = requireLocalAdmin();
    const resident = findBuildingResident(userId, admin);
    if (resident.id === admin.id || resident.role !== 'RESIDENT') {
      throw forbidden('Administrators cannot be deactivated here');
    }
    if (hasOpenLoans(resident.id)) throw conflict('USER_HAS_OPEN_LOANS', 'The resident has running loans');

    resident.status = 'DEACTIVATED';
    for (const item of state.db.items) {
      if (item.ownerId === resident.id && item.status === 'ACTIVE') touchRecord(item, { status: 'PAUSED' });
    }
    state.db.locks = activeLocks().filter((lock) => lock.userId !== resident.id);
    const candidacy = pendingCandidacyOf(resident.id);
    if (candidacy) touchRecord(candidacy, { status: 'CANCELLED', decidedAt: nowIso(), decidedById: admin.id });
    recordSubjectAudit(
      'RESIDENT_DEACTIVATED',
      { buildingId: admin.buildingId, subjectId: resident.id, subjectLabel: resident.fullName },
      admin.id,
    );
  },
};
