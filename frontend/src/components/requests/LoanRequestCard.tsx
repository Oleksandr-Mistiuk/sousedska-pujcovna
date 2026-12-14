import { Link } from 'react-router';
import type { LoanRequest } from '../../types/loan.ts';
import { countDays, formatDateRange } from '../../utils/date.ts';
import { formatCzk, formatDayCount, formatDeposit } from '../../utils/format.ts';
import { describeConflict } from '../../utils/loanMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { Avatar } from '../ui/Avatar.tsx';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { Card } from '../ui/Card.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { SummaryList } from '../ui/SummaryList.tsx';
import { BorrowerStats } from './BorrowerStats.tsx';

interface LoanRequestCardProps {
  request: LoanRequest;
  isProcessing: boolean;
  onApprove: () => void;
  onReject: () => void;
}

export function LoanRequestCard({ request, isProcessing, onApprove, onReject }: LoanRequestCardProps) {
  const { loan, item, borrower, conflicts } = request;
  const hasBlockingConflict = conflicts.some((conflict) => conflict.isBlocking);

  return (
    <Card as="article" className="mb-3.5">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Avatar userId={borrower.id} fullName={borrower.fullName} />
        <div className="min-w-48 flex-1">
          <div className="flex flex-wrap items-center gap-x-2">
            <strong>{borrower.fullName}</strong>
            <span className="text-muted">byt {borrower.flatNumber}</span>
          </div>
          <BorrowerStats borrower={borrower} />
        </div>
        <Badge tone="warning">Čeká na schválení</Badge>
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-[96px_minmax(0,1fr)]">
        <ItemPicture
          illustration={item.illustration}
          imageUrl={item.imageUrl}
          tone={item.category.tone}
          className="hidden aspect-square w-24 rounded-[10px] sm:grid"
        />
        <SummaryList
          rows={[
            { label: 'Předmět', value: item.title },
            { label: 'Termín', value: `${formatDateRange(loan)} · ${formatDayCount(countDays(loan))}` },
            { label: 'Poplatek celkem', value: loan.totalFee > 0 ? formatCzk(loan.totalFee) : 'Zdarma' },
            { label: 'Vratná kauce', value: formatDeposit(loan.deposit) },
          ]}
        />
      </div>

      {loan.note && (
        <blockquote className="my-2.5 border-l-3 border-line px-3.5 py-2 text-muted italic">„{loan.note}“</blockquote>
      )}

      {conflicts.map((conflict) => (
        <Alert
          key={`${conflict.kind}-${conflict.from}`}
          tone={conflict.isBlocking ? 'danger' : 'warning'}
          className="my-2.5"
        >
          {describeConflict(conflict)}
        </Alert>
      ))}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="success" disabled={isProcessing || hasBlockingConflict} onClick={onApprove}>
          Schválit
        </Button>
        <Button variant="danger" disabled={isProcessing} onClick={onReject}>
          Zamítnout
        </Button>
        <Link to={`/messages/${loan.id}`} className={buttonClassNames('secondary')}>
          Napsat zprávu
        </Link>
      </div>
      {hasBlockingConflict && (
        <p className="mt-2 text-[13px] text-muted">
          Termín koliduje – před schválením se se zájemcem v chatu domluvte na úpravě termínu, nebo žádost zamítněte.
        </p>
      )}
    </Card>
  );
}
