import { useParams } from 'react-router';
import { ConversationPanel } from '../components/messages/ConversationPanel.tsx';
import { ThreadList } from '../components/messages/ThreadList.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useConversationList } from '../hooks/useConversations.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** UC4 – conversations bound to loans; the handover is agreed and confirmed here. */
export function MessagesPage() {
  const { loanId } = useParams();
  const list = useConversationList();
  const conversations = list.data;
  const selectedLoanId = loanId ?? conversations?.[0]?.overview.loan.id;

  return (
    <>
      <PageHeader title="Zprávy" description="Každá konverzace je vázaná na konkrétní výpůjčku" />

      {list.error !== undefined && !conversations && <Alert tone="danger">{getErrorMessage(list.error)}</Alert>}
      {!conversations && list.error === undefined && <LoadingIndicator label="Načítání konverzací…" />}

      {conversations &&
        (selectedLoanId === undefined ? (
          <EmptyState title="Zatím žádné konverzace" description="Vlákno vznikne s první žádostí o výpůjčku." />
        ) : (
          <div className="grid overflow-hidden rounded-2xl border border-line bg-card md:grid-cols-[300px_minmax(0,1fr)]">
            <ThreadList conversations={conversations} selectedLoanId={selectedLoanId} />
            {/* A different loan gets a fresh panel, so no draft or dialog leaks between conversations. */}
            <ConversationPanel key={selectedLoanId} loanId={selectedLoanId} onConversationChange={list.reload} />
          </div>
        ))}
    </>
  );
}
