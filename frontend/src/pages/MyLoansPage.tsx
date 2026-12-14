import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { LoanCard } from '../components/loans/LoanCard.tsx';
import { LoanDialogHost } from '../components/loans/LoanDialogHost.tsx';
import type { OpenLoanDialog } from '../components/loans/loanDialogs.ts';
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

/** Loans of the user on both sides: handover, extension, return, rating and disputes (UC5–UC9). */
export function MyLoansPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: LoansTab = searchParams.get('tab') === 'lent' ? 'lent' : 'borrowed';
  const loans = useMyLoans();
  const actions = useLoanActions(loans.reload);
  const [dialog, setDialog] = useState<OpenLoanDialog | null>(null);

  const list = loans.data?.[tab] ?? [];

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
          list.map((overview) => {
            const { loan, dispute } = overview;
            return (
              <LoanCard
                key={loan.id}
                overview={overview}
                isProcessing={actions.pendingLoanId === loan.id}
                handlers={{
                  onCancel: () => void actions.cancel(loan),
                  onOpenDialog: (kind) => {
                    setDialog({ kind, loanId: loan.id });
                  },
                  onDecideExtension: (isApproved) => void actions.decideExtension(loan, isApproved),
                  onAcceptClaim: () => {
                    if (dispute) void actions.acceptClaim(dispute.dispute);
                  },
                }}
              />
            );
          })
        ))}

      <LoanDialogHost
        dialog={dialog}
        overviews={list}
        actions={actions}
        onOpen={setDialog}
        onClose={() => {
          setDialog(null);
        }}
      />
    </>
  );
}
