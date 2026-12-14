import type { LoanOverview } from '../../types/loan.ts';
import { formatDate } from '../../utils/date.ts';
import { Alert } from '../ui/Alert.tsx';

/** State of the latest extension request of a running loan (UC6). */
export function ExtensionNotice({ overview }: { overview: LoanOverview }) {
  const { loan, side, counterpart } = overview;
  const { extension } = loan;
  if (!extension || (loan.status !== 'ACTIVE' && loan.status !== 'OVERDUE')) return null;

  const newDate = formatDate(extension.to);
  switch (extension.status) {
    case 'PENDING':
      return (
        <Alert tone="warning" className="mt-2.5">
          {side === 'BORROWER'
            ? `Žádost o prodloužení do ${newDate} čeká na schválení vlastníkem.`
            : `${counterpart.fullName} žádá o prodloužení do ${newDate}: „${extension.reason}“`}
        </Alert>
      );
    case 'REJECTED':
      return side === 'BORROWER' ? (
        <Alert tone="info" className="mt-2.5">
          Vlastník prodloužení do {newDate} zamítl – platí původní termín vrácení.
        </Alert>
      ) : null;
    case 'APPROVED':
      return null;
  }
}
