import { useCallback } from 'react';
import { getExtensionOptions } from '../services/loanService.ts';
import { useAsyncData } from './useAsyncData.ts';

/** Candidate return dates of an extension, as the server evaluates them right now (UC6). */
export function useExtensionOptions(loanId: string) {
  const load = useCallback(() => getExtensionOptions(loanId), [loanId]);
  return useAsyncData(load);
}
