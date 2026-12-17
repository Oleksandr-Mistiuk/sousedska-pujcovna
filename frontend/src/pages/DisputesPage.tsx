import { DisputeTable } from '../components/disputes/DisputeTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useBuildingDisputes } from '../hooks/useDisputes.ts';
import { useResidentBuilding } from '../hooks/useSession.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** UC10 – disputes of the building for its local administrator. */
export function DisputesPage() {
  const building = useResidentBuilding();
  const disputes = useBuildingDisputes();

  return (
    <>
      <PageHeader title="Spory a incidenty" description={`${building.name} · primární arbitráž a rozdělení kauce`} />
      <Alert tone="info" className="mb-4">
        Pokud jste účastníkem sporu, případ se automaticky předá jinému nezávislému správci domu, nebo – pokud žádný není –
        globálnímu administrátorovi.
      </Alert>

      {disputes.error !== undefined && <Alert tone="danger">{getErrorMessage(disputes.error)}</Alert>}
      {!disputes.data && disputes.error === undefined && <LoadingIndicator label="Načítání sporů…" />}
      {disputes.data &&
        (disputes.data.length === 0 ? (
          <EmptyState title="Žádné spory" description="V domě aktuálně neprobíhá žádný incident." />
        ) : (
          <DisputeTable entries={disputes.data} detailPath="/building/disputes" />
        ))}
    </>
  );
}
