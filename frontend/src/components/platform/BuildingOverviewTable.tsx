import type { BuildingOverview } from '../../types/platform.ts';
import { Badge } from '../ui/Badge.tsx';
import { DataTable } from '../ui/DataTable.tsx';

/** Buildings of the platform with their administrators and open matters. */
export function BuildingOverviewTable({ buildings }: { buildings: BuildingOverview[] }) {
  return (
    <DataTable
      columns={['Dům', 'Lokální správci', 'Sousedé', 'Čeká na ověření', 'Otevřené spory']}
      rows={buildings.map(({ building, adminNames, residentCount, pendingMembers, openDisputes }) => ({
        key: building.id,
        cells: [
          <b key="name">{building.name}</b>,
          adminNames.length > 0 ? adminNames.join(', ') : <Badge key="none" tone="danger">Bez správce</Badge>,
          String(residentCount),
          String(pendingMembers),
          String(openDisputes),
        ],
      }))}
    />
  );
}
