import type { AuditLogRow } from '../../types/platform.ts';
import { formatTimestamp } from '../../utils/date.ts';
import { describeAuditEntry } from '../../utils/platformMessages.ts';
import { DataTable } from '../ui/DataTable.tsx';

/** Immutable record of the decisions of administrators and of the system. */
export function AuditLogTable({ rows }: { rows: AuditLogRow[] }) {
  return (
    <DataTable
      columns={['Čas', 'Dům', 'Kdo', 'Akce']}
      rows={rows.map(({ entry, buildingName, actorName }) => ({
        key: entry.id,
        cells: [
          <span key="at" className="whitespace-nowrap">
            {formatTimestamp(entry.at)}
          </span>,
          buildingName ?? 'Celá platforma',
          actorName ?? 'Systém',
          describeAuditEntry(entry),
        ],
      }))}
    />
  );
}
