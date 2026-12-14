import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { HandoverDialog } from '../components/loans/HandoverDialog.tsx';
import { LoanCard } from '../components/loans/LoanCard.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Tabs } from '../components/ui/Tabs.tsx';
import { useLoanActions } from '../hooks/useLoanActions.ts';
import { useMyLoans } from '../hooks/useMyLoans.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

type LoansTab = 'borrowed' | 'lent';

const EMPTY_TEXTS: Record<LoansTab, string> = {
  borrowed: 'Najděte si něco v katalogu domu.',
  lent: 'Až si od vás soused něco půjčí, uvidíte to zde.',
};

/** Loans of the user on both sides; the owner confirms handovers here (UC5). */
export function MyLoansPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: LoansTab = searchParams.get('tab') === 'lent' ? 'lent' : 'borrowed';
  const loans = useMyLoans();
  const actions = useLoanActions(loans.reload);
  const [handoverLoanId, setHandoverLoanId] = useState<string | null>(null);

  const list = loans.data?.[tab] ?? [];
  const handoverOverview = loans.data?.lent.find(
    (overview) => overview.loan.id === handoverLoanId && overview.actions.includes('CONFIRM_HANDOVER'),
  );

  return (
    <>
      <PageHeader title="Moje půjčky" description="Předání, vracení, prodloužení a vyúčtování kaucí" />

      <Tabs
        label="Strana výpůjčky"
        value={tab}
        options={[
          { value: 'borrowed', label: `Moje výpůjčky (${String(loans.data?.borrowed.length ?? 0)})` },
          { value: 'lent', label: `Půjčené sousedům (${String(loans.data?.lent.length ?? 0)})` },
        ]}
        onChange={(next) => {
          setSearchParams(next === 'lent' ? { tab: 'lent' } : {}, { replace: true });
        }}
      />

      {loans.error !== undefined && <Alert tone="danger">{getErrorMessage(loans.error)}</Alert>}
      {!loans.data && loans.error === undefined && <LoadingIndicator label="Načítání výpůjček…" />}

      {loans.data &&
        (list.length === 0 ? (
          <EmptyState title="Zatím tu nic není" description={EMPTY_TEXTS[tab]} />
        ) : (
          list.map((overview) => (
            <LoanCard
              key={overview.loan.id}
              overview={overview}
              isProcessing={actions.pendingLoanId === overview.loan.id}
              onCancel={() => void actions.cancel(overview.loan)}
              onConfirmHandover={() => {
                setHandoverLoanId(overview.loan.id);
              }}
            />
          ))
        ))}

      {handoverOverview && (
        <HandoverDialog
          overview={handoverOverview}
          isProcessing={actions.pendingLoanId === handoverOverview.loan.id}
          onConfirm={(details) => actions.confirmHandover(handoverOverview.loan, details)}
          onCancelLoan={() => actions.cancelHandover(handoverOverview.loan)}
          onClose={() => {
            setHandoverLoanId(null);
          }}
        />
      )}
    </>
  );
}
