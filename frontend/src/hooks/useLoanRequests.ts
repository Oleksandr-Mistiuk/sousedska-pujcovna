import { useState } from 'react';
import { approveLoanRequest, getLoanRequestsOverview, rejectLoanRequest } from '../services/loanRequestService.ts';
import type { LoanDecision, LoanRequest } from '../types/loan.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';
import { useAsyncData } from './useAsyncData.ts';
import { useSession } from './useSession.ts';
import { useToast } from './useToast.ts';

/** Owner's pending loan requests and the approve / reject actions (UC3). */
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

  return {
    overview: overview.data,
    error: overview.error,
    isLoading: overview.isLoading,
    processingLoanId,
    approve: (request: LoanRequest) => decide(request, 'APPROVED'),
    reject: (request: LoanRequest) => decide(request, 'REJECTED'),
  };
}
