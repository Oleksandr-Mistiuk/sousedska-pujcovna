import { useCallback, useState } from 'react';
import {
  decideDispute,
  getDisputeDetail,
  listBuildingDisputes,
  listEscalatedDisputes,
} from '../services/disputeService.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { loanToasts } from '../utils/loanMessages.ts';
import type { ActionResult } from '../types/feedback.ts';
import { useAsyncData } from './useAsyncData.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/** Disputes of the local administrator's building (UC10). */
export function useBuildingDisputes() {
  return useAsyncData(listBuildingDisputes);
}

/** Central queue of the global administrator (UC17). */
export function useEscalatedDisputes() {
  return useAsyncData(listEscalatedDisputes);
}

/** Case file of one dispute and the arbiter's decision (UC10), or the final one of the global administrator (UC17). */
export function useDisputeDetail(disputeId: string) {
  const load = useCallback(() => getDisputeDetail(disputeId), [disputeId]);
  const detail = useAsyncData(load);
  const { refreshNavigationCounts } = useSession();
  const { showToast } = useToast();
  const [isDeciding, setIsDeciding] = useState(false);

  const decide = async (ownerAmount: number, justification: string): Promise<ActionResult> => {
    const expectedVersion = detail.data?.dispute.version;
    if (expectedVersion === undefined) return { ok: false, message: getErrorMessage(undefined) };
    setIsDeciding(true);
    try {
      const decided = await decideDispute(disputeId, { expectedVersion, ownerAmount, justification });
      const isFinal = decided.dispute.resolution?.level === 'GLOBAL';
      showToast(isFinal ? loanToasts.disputeDecidedFinally : loanToasts.disputeDecided, 'success');
      return { ok: true };
    } catch (error: unknown) {
      return { ok: false, message: getErrorMessage(error) };
    } finally {
      setIsDeciding(false);
      // A failed decision (e.g. a second tab decided first) must show the current state.
      detail.reload();
      refreshNavigationCounts();
    }
  };

  return { detail: detail.data, error: detail.error, isDeciding, decide };
}
