import type { ResidentEntry } from '../../types/community.ts';
import type { UserSummary } from '../../types/user.ts';
import { formatRating } from '../../utils/format.ts';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { DataTable } from '../ui/DataTable.tsx';
import { UserCell } from './UserCell.tsx';

interface ResidentTableProps {
  residents: ResidentEntry[];
  pendingResidentId: string | null;
  isAdminCapacityFull: boolean;
  onNominate: (resident: UserSummary) => void;
  onDeactivate: (resident: UserSummary) => void;
}

type RoleActionsProps = Omit<ResidentTableProps, 'residents'> & { entry: ResidentEntry };

/** Nomination and deactivation of one resident; administrators and running loans have none. */
function RoleActions({ entry, pendingResidentId, isAdminCapacityFull, onNominate, onDeactivate }: RoleActionsProps) {
  const { resident, isAdmin, hasOpenLoans, pendingCandidacy } = entry;
  const isPending = pendingResidentId === resident.id;
  if (isAdmin) return <Badge tone="info">Správce domu</Badge>;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {pendingCandidacy ? (
        <Badge tone="info">{pendingCandidacy.origin === 'NOMINATION' ? 'Výzva odeslána' : 'Kandiduje'}</Badge>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          disabled={isPending || isAdminCapacityFull}
          onClick={() => {
            onNominate(resident);
          }}
        >
          Jmenovat zástupcem
        </Button>
      )}
      {hasOpenLoans ? (
        <span className="text-[13px] text-muted">Má rozpracované výpůjčky</span>
      ) : (
        <Button
          variant="danger"
          size="sm"
          disabled={isPending}
          onClick={() => {
            onDeactivate(resident);
          }}
        >
          Deaktivovat
        </Button>
      )}
    </span>
  );
}

/** UC15/UC16 – verified residents of the building with the administrator's actions. */
export function ResidentTable({ residents, ...actions }: ResidentTableProps) {
  return (
    <DataTable
      columns={['Soused', 'Byt', 'Hodnocení', 'Výpůjčky', 'Akce']}
      rows={residents.map((entry) => ({
        key: entry.resident.id,
        cells: [
          <UserCell key="user" userId={entry.resident.id} fullName={entry.resident.fullName} />,
          entry.resident.flatNumber,
          entry.resident.rating === null ? '–' : `★ ${formatRating(entry.resident.rating)}`,
          String(entry.resident.completedLoans),
          <RoleActions key="actions" entry={entry} {...actions} />,
        ],
      }))}
    />
  );
}
