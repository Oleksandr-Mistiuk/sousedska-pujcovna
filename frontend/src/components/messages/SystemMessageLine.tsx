import type { SystemMessage } from '../../types/message.ts';
import { describeSystemEvent } from '../../utils/chatMessages.ts';
import { formatTimestamp } from '../../utils/date.ts';

export function SystemMessageLine({ message }: { message: SystemMessage }) {
  return (
    <p className="self-center rounded-full border border-line bg-page px-3 py-1 text-center text-[13px] text-muted">
      {describeSystemEvent(message.event)} · {formatTimestamp(message.createdAt)}
    </p>
  );
}
