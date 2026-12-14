import { EmptyState } from '../components/ui/EmptyState.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';

/**
 * UC17 – central queue of the global administrator.
 * Disputes do not exist until UC9–UC10 are implemented, so the queue is empty for now.
 */
export function EscalationsPage() {
  return (
    <>
      <PageHeader title="Eskalované spory" description="Odvolání, střet zájmů a nečinnost lokálních správců" />
      <EmptyState title="Centrální fronta je prázdná" description="Žádný spor nečeká na finální arbitráž." />
    </>
  );
}
