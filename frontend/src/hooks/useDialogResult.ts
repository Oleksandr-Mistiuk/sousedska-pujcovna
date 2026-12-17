import { useState } from 'react';
import type { ActionResult } from '../types/feedback.ts';

/**
 * Outcome handling of a modal form: success closes the dialog (or moves on), a failure (validation or
 * a refusal of the server) stays visible inside it – a toast would hide behind the backdrop.
 */
export function useDialogResult(onSuccess: () => void) {
  const [error, setError] = useState<string | null>(null);
  const handleResult = (result: ActionResult) => {
    if (result.ok) onSuccess();
    else setError(result.message);
  };
  return { error, setError, handleResult };
}
