import type { AdminCandidacy, CandidacyCriterion, CandidacyEntry } from '../../../types/community.ts';
import type { LoanStatus } from '../../../types/loan.ts';
import type { Building, User } from '../../../types/user.ts';
import { evaluateCandidacy, globalReviewReasonOf, MAX_LOCAL_ADMINS } from '../../../utils/adminPolicy.ts';
import { flatNumbersOf, normalizeEmail } from '../../../utils/registrationPolicy.ts';
import type { BuildingInvite, StoredBuilding } from '../mockData.ts';
import { findUser, ownedItemIds, toSummary, touchRecord } from './access.ts';
import { recordSubjectAudit } from './auditLog.ts';
import { conflict, notFound } from './serverErrors.ts';
import { nowIso, state } from './serverState.ts';

/* Shared rules of the community of a building (UC14–UC16): buildings, administrators, candidacies. */

export function findBuilding(buildingId: string): StoredBuilding {
  const building = state.db.buildings.find((candidate) => candidate.id === buildingId);
  if (!building) throw notFound();
  return building;
}

/** The public part of a building; the layout of flats stays on the server. */
export function toBuilding(stored: StoredBuilding): Building {
  const { id, name, street, streetNumber, registryNumber, district } = stored;
  return { id, name, street, streetNumber, registryNumber, district };
}

export function flatNumbersOfBuilding(building: StoredBuilding): string[] {
  return flatNumbersOf(building.floorCount, building.flatsPerFloor);
}

export function buildingNameOf(buildingId: string | null): string | null {
  return state.db.buildings.find((candidate) => candidate.id === buildingId)?.name ?? null;
}

export function inviteOf(buildingId: string): BuildingInvite {
  const invite = state.db.invites.find((candidate) => candidate.buildingId === buildingId);
  if (!invite) throw notFound();
  return invite;
}

/** Active local administrators of a building. */
export function localAdminsOf(buildingId: string): User[] {
  return state.db.users.filter(
    (user) => user.role === 'LOCAL_ADMIN' && user.status === 'VERIFIED_RESIDENT' && user.buildingId === buildingId,
  );
}

export function verifiedResidentsOf(buildingId: string): User[] {
  return state.db.users.filter((user) => user.status === 'VERIFIED_RESIDENT' && user.buildingId === buildingId);
}

/** Checked again at the moment of every promotion, so two approvals at once never exceed the limit. */
export function requireAdminCapacity(buildingId: string): void {
  if (localAdminsOf(buildingId).length >= MAX_LOCAL_ADMINS) {
    throw conflict('ADMIN_CAPACITY_REACHED', `The building already has ${String(MAX_LOCAL_ADMINS)} administrators`);
  }
}

const OPEN_LOAN_STATUSES: ReadonlySet<LoanStatus> = new Set(['PENDING', 'APPROVED', 'ACTIVE', 'OVERDUE', 'DISPUTE']);

/** A running loan or request of the user, as the borrower or as the owner. */
export function hasOpenLoans(userId: string): boolean {
  const ownItems = ownedItemIds(userId);
  return state.db.loans.some(
    (loan) => OPEN_LOAN_STATUSES.has(loan.status) && (loan.borrowerId === userId || ownItems.has(loan.itemId)),
  );
}

/** Disputes the user lost as a borrower: an arbiter or an agreement awarded the owner a part of the deposit. */
function lostDisputesOf(userId: string): number {
  return state.db.disputes.filter(
    (dispute) => dispute.borrowerId === userId && dispute.status === 'RESOLVED' && dispute.resolution !== null,
  ).length;
}

export function criteriaFor(user: User): CandidacyCriterion[] {
  return evaluateCandidacy({
    isVerified: user.status === 'VERIFIED_RESIDENT',
    completedLoans: user.completedLoans,
    rating: user.rating,
    lostDisputes: lostDisputesOf(user.id),
    adminCount: user.buildingId === null ? 0 : localAdminsOf(user.buildingId).length,
  });
}

export function pendingCandidacyOf(userId: string): AdminCandidacy | null {
  return state.db.candidacies.find((candidacy) => candidacy.userId === userId && candidacy.status === 'PENDING') ?? null;
}

export function requireNoPendingCandidacy(userId: string): void {
  if (pendingCandidacyOf(userId)) throw conflict('CANDIDACY_PENDING', 'A candidacy is already waiting for a decision');
}

export function findCandidacy(candidacyId: string): AdminCandidacy {
  const candidacy = state.db.candidacies.find((candidate) => candidate.id === candidacyId);
  if (!candidacy) throw notFound();
  return candidacy;
}

export function toCandidacyEntry(candidacy: AdminCandidacy): CandidacyEntry {
  return {
    candidacy,
    candidate: toSummary(findUser(candidacy.userId)),
    buildingName: buildingNameOf(candidacy.buildingId) ?? '',
    globalReason: globalReviewReasonOf(candidacy, localAdminsOf(candidacy.buildingId).length, nowIso()),
  };
}

/** The candidate becomes a local administrator; capacity and status are checked in the same transaction. */
export function promoteToAdmin(candidacy: AdminCandidacy, deciderId: string): void {
  const candidate = findUser(candidacy.userId);
  if (candidate.status !== 'VERIFIED_RESIDENT' || candidate.buildingId !== candidacy.buildingId) {
    throw conflict('INVALID_STATE', 'The candidate is no longer a resident of the building');
  }
  requireAdminCapacity(candidacy.buildingId);
  candidate.role = 'LOCAL_ADMIN';
  touchRecord(candidacy, { status: 'APPROVED', decidedAt: nowIso(), decidedById: deciderId });
  recordSubjectAudit(
    candidacy.origin === 'NOMINATION' ? 'NOMINATION_ACCEPTED' : 'CANDIDACY_APPROVED',
    { buildingId: candidacy.buildingId, subjectId: candidate.id, subjectLabel: candidate.fullName },
    deciderId,
  );
}

/** Registration and sign-in are refused for a blocked e-mail (IP ranges are checked by the real backend only). */
export function isEmailBlocked(email: string): boolean {
  const normalized = normalizeEmail(email);
  return state.db.accountBlocks.some((block) => block.kind === 'EMAIL' && block.value === normalized);
}
