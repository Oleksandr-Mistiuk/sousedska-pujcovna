import type { ResolvedLoanRequest } from '../../types/loan.ts';
import { formatTime } from '../../utils/date.ts';
import { Badge } from '../ui/Badge.tsx';
import { DataTable } from '../ui/DataTable.tsx';

const COLUMNS = ['Čas', 'Předmět', 'Zájemce', 'Výsledek'] as const;

/** Requests the owner decided today. */
export function ResolvedRequestsTable({ requests }: { requests: ResolvedLoanRequest[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={requests.map((request) => ({
        key: request.loanId,
        cells: [
          formatTime(request.decidedAt),
          request.itemTitle,
          request.borrowerName,
          <Badge key="result" tone={request.decision === 'APPROVED' ? 'success' : 'danger'}>
            {request.decision === 'APPROVED' ? 'Schváleno' : 'Zamítnuto'}
          </Badge>,
        ],
      }))}
    />
  );
}
