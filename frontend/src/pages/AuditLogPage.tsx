import { useState } from 'react';
import { AuditLogTable } from '../components/platform/AuditLogTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Select } from '../components/ui/Select.tsx';
import { useAuditLog } from '../hooks/usePlatform.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

const ALL_BUILDINGS = 'all';

/** Audit log of the decisions of administrators and the system, for the global administrator. */
export function AuditLogPage() {
  const [buildingFilter, setBuildingFilter] = useState(ALL_BUILDINGS);
  const { rows, buildings } = useAuditLog(buildingFilter === ALL_BUILDINGS ? null : buildingFilter);

  return (
    <>
      <PageHeader
        title="Auditní log rozhodnutí"
        description="Neměnný záznam rozhodnutí správců a systému"
        actions={
          <Select
            label="Dům"
            value={buildingFilter}
            options={[
              { value: ALL_BUILDINGS, label: 'Všechny domy' },
              ...buildings.map((building) => ({ value: building.id, label: building.name })),
            ]}
            onChange={setBuildingFilter}
          />
        }
      />
      {rows.error !== undefined && <Alert tone="danger">{getErrorMessage(rows.error)}</Alert>}
      {!rows.data && rows.error === undefined && <LoadingIndicator label="Načítání záznamů…" />}
      {rows.data &&
        (rows.data.length === 0 ? (
          <EmptyState title="Žádné záznamy" description="V tomto domě zatím nikdo nic nerozhodl." />
        ) : (
          <AuditLogTable rows={rows.data} />
        ))}
    </>
  );
}
