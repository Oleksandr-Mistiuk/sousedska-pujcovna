import { Link } from 'react-router';
import type { ExtensionRequest } from '../../types/loan.ts';
import { formatDate } from '../../utils/date.ts';
import { formatCzk } from '../../utils/format.ts';
import { describeConflict } from '../../utils/loanMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { Avatar } from '../ui/Avatar.tsx';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { Card } from '../ui/Card.tsx';

interface ExtensionRequestCardProps {
  request: ExtensionRequest;
  isProcessing: boolean;
  onDecide: (isApproved: boolean) => void;
}

/** UC6 – a borrower asks the owner to keep the item longer. */
export function ExtensionRequestCard({ request, isProcessing, onDecide }: ExtensionRequestCardProps) {
  const { loan, item, borrower, extension, newTotalFee, conflicts } = request;
  const hasBlockingConflict = conflicts.some((conflict) => conflict.isBlocking);

  return (
    <Card as="article" className="mb-3.5">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <Avatar userId={borrower.id} fullName={borrower.fullName} />
        <div className="min-w-48 flex-1">
          <div className="flex flex-wrap items-center gap-x-2">
            <strong>{borrower.fullName}</strong>
            <span className="text-muted">byt {borrower.flatNumber}</span>
          </div>
          <p className="text-sm text-muted">
            {item.title} · prodloužení z {formatDate(loan.to)} na <b className="text-ink">{formatDate(extension.to)}</b> ·
            nový poplatek {newTotalFee > 0 ? formatCzk(newTotalFee) : 'zdarma'}
          </p>
        </div>
      </div>

      <blockquote className="my-2.5 border-l-3 border-line px-3.5 py-2 text-muted italic">„{extension.reason}“</blockquote>

      {conflicts.map((conflict) => (
        <Alert key={`${conflict.kind}-${conflict.from}`} tone={conflict.isBlocking ? 'danger' : 'warning'} className="my-2.5">
          {describeConflict(conflict)}
        </Alert>
      ))}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          variant="success"
          disabled={isProcessing || hasBlockingConflict}
          onClick={() => {
            onDecide(true);
          }}
        >
          Schválit prodloužení
        </Button>
        <Button
          variant="danger"
          disabled={isProcessing}
          onClick={() => {
            onDecide(false);
          }}
        >
          Zamítnout
        </Button>
        <Link to={`/messages/${loan.id}`} className={buttonClassNames('secondary')}>
          Napsat zprávu
        </Link>
      </div>
    </Card>
  );
}
