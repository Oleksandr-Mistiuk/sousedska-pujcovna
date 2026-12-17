import { useState } from 'react';
import { approveLoanRequest, getLoanRequestsOverview, rejectLoanRequest } from '../services/loanRequestService.ts';
import type { ExtensionRequest, LoanDecision, LoanRequest } from '../types/loan.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { useAsyncData } from './useAsyncData.ts';
import { useLoanActions } from './useLoanActions.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/** Owner's pending loan requests and extension requests with their decisions (UC3, UC6). */
export function useLoanRequests() {
  const overview = useAsyncData(getLoanRequestsOverview);
  const { refreshNavigationCounts } = useSession();
  const { showToast } = useToast();
  const [processingLoanId, setProcessingLoanId] = useState<string | null>(null);

  const decide = async (request: LoanRequest, decision: LoanDecision) => {
    setProcessingLoanId(request.loan.id);
    try {
      if (decision === 'APPROVED') {
        await approveLoanRequest(request.loan.id, { expectedVersion: request.loan.version });
        showToast(`Schváleno. ${request.borrower.fullName} dostává notifikaci a může si s vámi domluvit předání.`, 'success');
      } else {
        await rejectLoanRequest(request.loan.id, { expectedVersion: request.loan.version });
        showToast('Žádost zamítnuta, termín je opět volný.');
      }
    } catch (error: unknown) {
      showToast(getErrorMessage(error), 'danger');
    } finally {
      setProcessingLoanId(null);
      // Decisions change conflicts of other requests – always reload from the server.
      overview.reload();
      refreshNavigationCounts();
    }
  };

  // Extension requests (UC6) share the life-cycle actions of a loan.
  const loanActions = useLoanActions(() => {
    overview.reload();
  });

  return {
    overview: overview.data,
    decidingExtensionLoanId: loanActions.pendingLoanId,
    decideExtension: (request: ExtensionRequest, isApproved: boolean) =>
      loanActions.decideExtension(request.loan, isApproved),
    error: overview.error,
    isLoading: overview.isLoading,
    processingLoanId,
    approve: (request: LoanRequest) => decide(request, 'APPROVED'),
    reject: (request: LoanRequest) => decide(request, 'REJECTED'),
  };
}
