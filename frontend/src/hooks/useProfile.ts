import { getMyProfile, respondToNomination, submitCandidacy } from '../services/profileService.ts';
import type { AdminCandidacy } from '../types/community.ts';
import { communityToasts } from '../utils/communityMessages.ts';
import { useActionRunner } from './useActionRunner.ts';
import { useAsyncData } from './useAsyncData.ts';
import { useSession } from './useSession.ts';

/** "Můj profil" with the application for the administrator role and the answer to a nomination (UC15). */
export function useProfile() {
  const profile = useAsyncData(getMyProfile);
  const { refreshSession } = useSession();
  const { pendingId, run, reportFailure } = useActionRunner(profile.reload);

  return {
    profile,
    isProcessing: pendingId !== null,
    apply: async () => {
      reportFailure(await run('candidacy', submitCandidacy, communityToasts.candidacySubmitted));
    },
    respond: async (candidacy: AdminCandidacy, accept: boolean) => {
      const result = await run(
        candidacy.id,
        () => respondToNomination(candidacy.id, { expectedVersion: candidacy.version, accept }),
        accept ? communityToasts.nominationAccepted : communityToasts.nominationDeclined,
      );
      reportFailure(result);
      // A new role changes the navigation and the route guards.
      if (result.ok && accept) await refreshSession();
    },
  };
}
