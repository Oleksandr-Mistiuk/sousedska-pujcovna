import { Link } from 'react-router';
import type { DisputeListEntry } from '../../types/dispute.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { PROBLEM_KIND_LABELS } from '../../utils/disputeMessages.ts';
import { formatCzk } from '../../utils/format.ts';
import { Badge } from '../ui/Badge.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { DataTable } from '../ui/DataTable.tsx';
import { DisputeStatusBadge } from './DisputeStatusBadge.tsx';

const COLUMNS = ['Předmět', 'Účastníci', 'Důvod', 'Nárok / kauce', 'Stav', 'Akce'] as const;

interface DisputeTableProps {
  entries: DisputeListEntry[];
  /** Route of the case file, e.g. "/building/disputes". */
  detailPath: string;
}

/** Disputes of a building or the global queue; a party of a dispute cannot open it. */
export function DisputeTable({ entries, detailPath }: DisputeTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={entries.map(({ dispute, itemTitle, owner, borrower, isConflictOfInterest, canDecide }) => ({
        key: dispute.id,
        cells: [
          <span key="item">
            <b>{itemTitle}</b>
            <br />
            <span className="text-muted">{formatDate(dateOfTimestamp(dispute.createdAt))}</span>
          </span>,
          `${owner.fullName} → ${borrower.fullName}`,
          PROBLEM_KIND_LABELS[dispute.kind],
          `${formatCzk(dispute.claimAmount)} / ${formatCzk(dispute.deposit)}`,
          <span key="status" className="flex flex-wrap gap-1">
            <DisputeStatusBadge status={dispute.status} />
            {isConflictOfInterest && <Badge tone="warning">Střet zájmů</Badge>}
          </span>,
          isConflictOfInterest ? (
            <span key="action" className="text-muted">
              Nemůžete rozhodovat
            </span>
          ) : (
            <Link
              key="action"
              to={`${detailPath}/${dispute.id}`}
              className={buttonClassNames(canDecide ? 'primary' : 'secondary', 'sm')}
            >
              {canDecide ? 'Posoudit' : 'Detail'}
            </Link>
          ),
        ],
      }))}
    />
  );
}
