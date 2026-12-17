import { getMyLoans } from '../services/loanService.ts';
import { useAsyncData } from './useAsyncData.ts';

/** Loans of the signed-in user – borrowed from neighbours and lent to them. */
export function useMyLoans() {
  return useAsyncData(getMyLoans);
}
