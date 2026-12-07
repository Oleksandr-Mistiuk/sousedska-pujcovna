import type { ResolvedLoanRequest } from '../../types/loan.ts';
import { formatTime } from '../../utils/date.ts';
import { Badge } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';

const COLUMNS = ['Čas', 'Předmět', 'Zájemce', 'Výsledek'] as const;
const CELL_CLASS =
  'border-line px-2.5 py-2.5 align-middle max-sm:grid max-sm:grid-cols-[7.5em_minmax(0,1fr)] max-sm:p-0.5 sm:border-b';

/** Requests the owner decided today. On narrow screens rows stack into label/value pairs. */
export function ResolvedRequestsTable({ requests }: { requests: ResolvedLoanRequest[] }) {
  return (
    <Card as="div">
      <table className="w-full border-collapse text-[15px] max-sm:text-sm">
        <thead className="max-sm:hidden">
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} className="border-b border-line px-2.5 py-2 text-left text-[13px] font-semibold text-muted">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => {
            const cells = [
              formatTime(request.decidedAt),
              request.itemTitle,
              request.borrowerName,
              <Badge key="result" tone={request.decision === 'APPROVED' ? 'success' : 'danger'}>
                {request.decision === 'APPROVED' ? 'Schváleno' : 'Zamítnuto'}
              </Badge>,
            ];
            return (
              <tr key={request.loanId} className="max-sm:grid max-sm:border-b max-sm:border-line max-sm:py-2.5 max-sm:last:border-b-0">
                {cells.map((cell, index) => (
                  <td key={COLUMNS[index]} className={CELL_CLASS}>
                    <span className="text-[13px] text-muted sm:hidden">{COLUMNS[index]}</span>
                    <span>{cell}</span>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
