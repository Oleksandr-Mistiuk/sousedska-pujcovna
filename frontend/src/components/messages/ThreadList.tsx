import { Link } from 'react-router';
import type { ConversationSummary } from '../../types/message.ts';
import { previewMessage } from '../../utils/chatMessages.ts';
import { classNames } from '../../utils/classNames.ts';
import { Avatar } from '../ui/Avatar.tsx';

interface ThreadListProps {
  conversations: ConversationSummary[];
  selectedLoanId: string;
}

/** One thread per loan, labelled with the other party and the item. */
export function ThreadList({ conversations, selectedLoanId }: ThreadListProps) {
  return (
    <nav
      aria-label="Konverzace"
      className="max-h-52 overflow-auto border-b border-line md:max-h-165 md:border-r md:border-b-0"
    >
      {conversations.map(({ overview, lastMessage }) => {
        const isSelected = overview.loan.id === selectedLoanId;
        return (
          <Link
            key={overview.loan.id}
            to={`/messages/${overview.loan.id}`}
            aria-current={isSelected ? 'page' : undefined}
            className={classNames(
              'flex w-full items-center gap-2.5 border-b border-line px-3.5 py-3 text-left',
              isSelected ? 'bg-primary-soft' : 'hover:bg-surface',
            )}
          >
            <Avatar userId={overview.counterpart.id} fullName={overview.counterpart.fullName} />
            <span className="min-w-0">
              <b className="block truncate">{overview.counterpart.fullName}</b>
              <small className="block truncate text-[13px] text-muted">{overview.item.title}</small>
              <small className="block truncate text-[13px] text-muted">{previewMessage(lastMessage)}</small>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
