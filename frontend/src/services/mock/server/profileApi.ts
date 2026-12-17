import type { AdminCandidacy, MyProfile, NominationResponseInput } from '../../../types/community.ts';
import { assertVersion, findUser, requireResident, touchRecord } from './access.ts';
import { recordSubjectAudit } from './auditLog.ts';
import {
  buildingNameOf,
  criteriaFor,
  findCandidacy,
  localAdminsOf,
  pendingCandidacyOf,
  promoteToAdmin,
  requireAdminCapacity,
  requireNoPendingCandidacy,
} from './community.ts';
import { houseRulesOf } from './offers.ts';
import { conflict, notFound } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* "Můj profil" of a resident and the way to the role of a local administrator (UC15). */

function latestCandidacyOf(userId: string): AdminCandidacy | null {
  return pendingCandidacyOf(userId) ?? state.db.candidacies.filter((candidacy) => candidacy.userId === userId).at(-1) ?? null;
}

export const profileApi = {
  getMyProfile(): MyProfile {
    const resident = requireResident();
    const user = findUser(resident.id);
    const candidacy = latestCandidacyOf(user.id);
    return {
      user,
      buildingName: buildingNameOf(resident.buildingId) ?? '',
      reviews: state.db.reviews
        .filter((review) => review.subjectId === user.id && review.publishedAt !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((review) => ({ review, authorName: findUser(review.authorId).fullName })),
      rules: houseRulesOf(resident.buildingId),
      adminCount: localAdminsOf(resident.buildingId).length,
      criteria: criteriaFor(user),
      candidacy,
      nominatedByName: candidacy?.nominatedById ? findUser(candidacy.nominatedById).fullName : null,
    };
  },

  /** The conditions are evaluated again on the server; capacity is checked again at the approval. */
  submitCandidacy(): AdminCandidacy {
    const resident = requireResident();
    if (resident.role !== 'RESIDENT') throw conflict('INVALID_STATE', 'The resident is already an administrator');
    requireNoPendingCandidacy(resident.id);
    requireAdminCapacity(resident.buildingId);
    if (criteriaFor(findUser(resident.id)).some((criterion) => !criterion.isMet)) {
      throw conflict('CANDIDACY_CRITERIA_NOT_MET', 'The resident does not meet the conditions');
    }
    const candidacy: AdminCandidacy = {
      id: nextId('candidacy'),
      userId: resident.id,
      buildingId: resident.buildingId,
      origin: 'APPLICATION',
      nominatedById: null,
      status: 'PENDING',
      createdAt: nowIso(),
      decidedAt: null,
      decidedById: null,
      rejectionReason: '',
      version: 1,
    };
    state.db.candidacies.push(candidacy);
    recordSubjectAudit(
      'CANDIDACY_SUBMITTED',
      { buildingId: resident.buildingId, subjectId: resident.id, subjectLabel: resident.fullName },
      resident.id,
    );
    return candidacy;
  },

  /** The nominated resident accepts (if there is still room for one more administrator) or declines. */
  respondToNomination(candidacyId: string, input: NominationResponseInput): AdminCandidacy {
    const resident = requireResident();
    const candidacy = findCandidacy(candidacyId);
    if (candidacy.userId !== resident.id || candidacy.origin !== 'NOMINATION') throw notFound();
    assertVersion(candidacy, input.expectedVersion);
    if (candidacy.status !== 'PENDING') throw conflict('INVALID_STATE', 'The nomination was already answered');

    if (input.accept) {
      promoteToAdmin(candidacy, resident.id);
    } else {
      touchRecord(candidacy, { status: 'REJECTED', decidedAt: nowIso(), decidedById: resident.id });
      recordSubjectAudit(
        'NOMINATION_DECLINED',
        { buildingId: resident.buildingId, subjectId: resident.id, subjectLabel: resident.fullName },
        resident.id,
      );
    }
    return candidacy;
  },
};
