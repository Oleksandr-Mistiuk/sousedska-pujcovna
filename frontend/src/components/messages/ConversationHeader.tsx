import type { LoanOverview } from '../../types/loan.ts';
import { formatDateRange } from '../../utils/date.ts';
import type { LoanDialogKind } from '../loans/loanDialogs.ts';
import { LoanStatusBadge } from '../loans/LoanStatusBadge.tsx';
import { Button } from '../ui/Button.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';

interface ConversationHeaderProps {
  overview: LoanOverview;
  onOpenDialog: (kind: LoanDialogKind) => void;
}

export function ConversationHeader({ overview, onOpenDialog }: ConversationHeaderProps) {
  const { loan, item, counterpart, actions } = overview;
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
      <ItemPicture
        illustration={item.illustration}
        imageUrl={item.imageUrl}
        tone={item.category.tone}
        className="size-11 flex-none rounded-[10px]"
      />
      <div className="min-w-40 flex-1">
        <strong className="block">{item.title}</strong>
        <span className="text-sm text-muted">
          {counterpart.fullName} · byt {counterpart.flatNumber} · {formatDateRange(loan)}
        </span>
      </div>
      <LoanStatusBadge status={loan.status} />
      {actions.includes('CONFIRM_HANDOVER') && (
        <Button
          size="sm"
          onClick={() => {
            onOpenDialog('handover');
          }}
        >
          Potvrdit předání
        </Button>
      )}
      {actions.includes('CONFIRM_RETURN') && (
        <Button
          size="sm"
          onClick={() => {
            onOpenDialog('return');
          }}
        >
          Potvrdit vrácení
        </Button>
      )}
    </div>
  );
}
