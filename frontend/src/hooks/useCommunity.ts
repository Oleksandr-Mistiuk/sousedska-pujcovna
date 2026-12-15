import {
  approveCandidacy,
  approveMembership,
  deactivateResident,
  getBuildingCommunity,
  getInviteCode,
  getPendingMembers,
  nominateAdmin,
  regenerateInviteCode,
  rejectCandidacy,
  rejectMembership,
} from '../services/communityService.ts';
import type { CandidacyEntry, InviteCode, PendingMember } from '../types/community.ts';
import type { UserSummary } from '../types/user.ts';
import { COMMUNITY_ERROR_OVERRIDES, communityToasts } from '../utils/communityMessages.ts';
import { useActionRunner } from './useActionRunner.ts';
import { useAsyncData } from './useAsyncData.ts';

/* Community of a building for its local administrator (UC15, UC16). Every change reloads its list. */

export function usePendingMembers() {
  const members = useAsyncData(getPendingMembers);
  const { pendingId, run, reportFailure } = useActionRunner(members.reload, COMMUNITY_ERROR_OVERRIDES);
  return {
    members,
    pendingRequestId: pendingId,
    approve: async ({ request, fullName }: PendingMember) => {
      reportFailure(
        await run(
          request.id,
          () => approveMembership(request.id, { expectedVersion: request.version }),
          communityToasts.membershipApproved(fullName),
        ),
      );
    },
    reject: ({ request, fullName }: PendingMember, reason: string) =>
      run(
        request.id,
        () => rejectMembership(request.id, { expectedVersion: request.version, reason }),
        communityToasts.membershipRejected(fullName),
      ),
  };
}

export function useInviteCode() {
  const code = useAsyncData(getInviteCode);
  const { pendingId, run, reportFailure } = useActionRunner(code.reload, COMMUNITY_ERROR_OVERRIDES);
  return {
    code,
    isRegenerating: pendingId !== null,
    regenerate: async (current: InviteCode) => {
      reportFailure(
        await run(
          'invite-code',
          () => regenerateInviteCode({ expectedVersion: current.version }),
          communityToasts.inviteCodeRegenerated,
        ),
      );
    },
  };
}

/** Candidacy decisions shared by the local administrator and the global administrator (UC15). */
export function useCandidacyDecisions(onChanged: () => void) {
  const { pendingId, run, reportFailure } = useActionRunner(onChanged, COMMUNITY_ERROR_OVERRIDES);
  return {
    pendingCandidacyId: pendingId,
    approve: async ({ candidacy, candidate }: CandidacyEntry) => {
      reportFailure(
        await run(
          candidacy.id,
          () => approveCandidacy(candidacy.id, { expectedVersion: candidacy.version }),
          communityToasts.candidacyApproved(candidate.fullName),
        ),
      );
    },
    reject: ({ candidacy, candidate }: CandidacyEntry, reason: string) =>
      run(
        candidacy.id,
        () => rejectCandidacy(candidacy.id, { expectedVersion: candidacy.version, reason }),
        communityToasts.candidacyRejected(candidate.fullName),
      ),
  };
}

export function useBuildingCommunity() {
  const community = useAsyncData(getBuildingCommunity);
  const { pendingId, run, reportFailure } = useActionRunner(community.reload, COMMUNITY_ERROR_OVERRIDES);
  return {
    community,
    pendingResidentId: pendingId,
    candidacyDecisions: useCandidacyDecisions(community.reload),
    nominate: async (resident: UserSummary) => {
      reportFailure(await run(resident.id, () => nominateAdmin(resident.id), communityToasts.nominated(resident.fullName)));
    },
    deactivate: (resident: UserSummary) =>
      run(resident.id, () => deactivateResident(resident.id), communityToasts.deactivated(resident.fullName)),
  };
}
