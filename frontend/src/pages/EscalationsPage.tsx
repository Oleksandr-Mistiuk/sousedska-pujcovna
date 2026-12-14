import { DisputeTable } from '../components/disputes/DisputeTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useEscalatedDisputes } from '../hooks/useDisputes.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/**
 * UC17 – central queue of the global administrator. Disputes arrive here since UC9–UC10
 * (appeal, conflict of interest, inactive local administrator); the final decision follows in UC17.
 */
export function EscalationsPage() {
  const disputes = useEscalatedDisputes();

  return (
    <>
      <PageHeader title="Eskalované spory" description="Odvolání, střet zájmů a nečinnost lokálních správců" />
      {disputes.error !== undefined && <Alert tone="danger">{getErrorMessage(disputes.error)}</Alert>}
      {!disputes.data && disputes.error === undefined && <LoadingIndicator label="Načítání sporů…" />}
      {disputes.data &&
        (disputes.data.length === 0 ? (
          <EmptyState title="Centrální fronta je prázdná" description="Žádný spor nečeká na finální arbitráž." />
        ) : (
          <DisputeTable entries={disputes.data} detailPath="/admin/escalations" />
        ))}
    </>
  );
}
