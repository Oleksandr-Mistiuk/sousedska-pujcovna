import { ExtensionRequestCard } from '../components/requests/ExtensionRequestCard.tsx';
import { LoanRequestCard } from '../components/requests/LoanRequestCard.tsx';
import { ResolvedRequestsTable } from '../components/requests/ResolvedRequestsTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useLoanRequests } from '../hooks/useLoanRequests.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** UC3 – the owner approves or rejects neighbours' loan requests; UC6 – and their extension requests. */
export function LoanRequestsPage() {
  const { overview, error, processingLoanId, approve, reject, decidingExtensionLoanId, decideExtension } =
    useLoanRequests();
  const isBusy = processingLoanId !== null || decidingExtensionLoanId !== null;

  return (
    <>
      <PageHeader title="Žádosti ke schválení" description="Posuďte žádosti sousedů o vaše předměty" />

      {error !== undefined && <Alert tone="danger">{getErrorMessage(error)}</Alert>}
      {!overview && error === undefined && <LoadingIndicator label="Načítání žádostí…" />}

      {overview && (
        <>
          {overview.pending.length === 0 && overview.extensions.length === 0 && (
            <EmptyState
              title="Žádné nevyřízené žádosti"
              description="Nové žádosti sousedů se objeví zde a v navigaci."
            />
          )}
          {overview.pending.map((request) => (
            <LoanRequestCard
              key={request.loan.id}
              request={request}
              isProcessing={isBusy}
              onApprove={() => void approve(request)}
              onReject={() => void reject(request)}
            />
          ))}

          {overview.extensions.length > 0 && (
            <>
              <h2 className="mt-6.5 mb-3 text-lg font-bold">Žádosti o prodloužení</h2>
              {overview.extensions.map((request) => (
                <ExtensionRequestCard
                  key={request.loan.id}
                  request={request}
                  isProcessing={isBusy}
                  onDecide={(isApproved) => void decideExtension(request, isApproved)}
                />
              ))}
            </>
          )}

          {overview.resolvedToday.length > 0 && (
            <>
              <h2 className="mt-6.5 mb-3 text-lg font-bold">Vyřízené dnes</h2>
              <ResolvedRequestsTable requests={overview.resolvedToday} />
            </>
          )}
        </>
      )}
    </>
  );
}
