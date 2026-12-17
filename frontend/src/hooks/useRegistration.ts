import { getMyRegistration, getRegistrationBuildings, register } from '../services/registrationService.ts';
import type { ActionResult } from '../types/feedback.ts';
import type { RegistrationInput } from '../types/community.ts';
import { communityToasts } from '../utils/communityMessages.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { useAsyncData } from './useAsyncData.ts';
import { usePolling } from './usePolling.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/** How often a waiting neighbour checks whether the administrator decided (another tab in the demo). */
const STATUS_POLL_MS = 5000;

async function loadRegistration() {
  const [registration, buildings] = await Promise.all([getMyRegistration(), getRegistrationBuildings()]);
  return { registration, buildings };
}

/**
 * UC14 – the registration of the signed-in newcomer. After a successful registration (or the
 * administrator's decision, noticed by polling) the session reloads and the route guard moves on.
 */
export function useRegistration() {
  const { user, refreshSession } = useSession();
  const { showToast } = useToast();
  const data = useAsyncData(loadRegistration);
  const isWaiting = user.status === 'PENDING_APPROVAL';

  usePolling(() => {
    if (isWaiting) void refreshSession();
  }, STATUS_POLL_MS);

  const submit = async (input: RegistrationInput): Promise<ActionResult> => {
    try {
      const result = await register(input);
      if (result.request?.status === 'APPROVED') showToast(communityToasts.registeredWithCode, 'success');
      await refreshSession();
      data.reload();
      return { ok: true };
    } catch (error: unknown) {
      return { ok: false, message: getErrorMessage(error) };
    }
  };

  return { data, submit };
}
