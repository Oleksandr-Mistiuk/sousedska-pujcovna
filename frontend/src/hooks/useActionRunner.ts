import { useState } from 'react';
import type { ActionResult } from '../types/feedback.ts';
import { getErrorMessage, type ErrorMessageOverrides } from '../utils/errorMessages.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/**
 * Runs state-changing requests of one screen: shows a success toast, turns a refusal of the server
 * into a message and – after any outcome, including 409 from a concurrent change – reloads the data
 * via `onChanged`, so the user always continues from the current state.
 * `pendingId` marks the record being changed, so only its buttons are disabled.
 */
export function useActionRunner(onChanged: () => void, errorOverrides?: ErrorMessageOverrides) {
  const { refreshNavigationCounts } = useSession();
  const { showToast } = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const run = async <TResult>(
    recordId: string,
    request: () => Promise<TResult>,
    successMessage: string | ((result: TResult) => string),
  ): Promise<ActionResult> => {
    setPendingId(recordId);
    try {
      const result = await request();
      showToast(typeof successMessage === 'string' ? successMessage : successMessage(result), 'success');
      return { ok: true };
    } catch (error: unknown) {
      return { ok: false, message: getErrorMessage(error, errorOverrides) };
    } finally {
      setPendingId(null);
      onChanged();
      refreshNavigationCounts();
    }
  };

  /** Actions started from a list or card report a failure as a toast (dialogs show it inline). */
  const reportFailure = (result: ActionResult) => {
    if (!result.ok) showToast(result.message, 'danger');
  };

  return { pendingId, run, reportFailure };
}
