import type { PhotoMessage, TextMessage } from '../../types/message.ts';
import { handoverPhotoCaption } from '../../utils/chatMessages.ts';
import { classNames } from '../../utils/classNames.ts';
import { formatTimestamp } from '../../utils/date.ts';

interface MessageBubbleProps {
  message: TextMessage | PhotoMessage;
  authorName: string;
  isMine: boolean;
}

/** Text or photo written by one of the parties; own messages are aligned to the right. */
export function MessageBubble({ message, authorName, isMine }: MessageBubbleProps) {
  const caption =
    message.kind === 'PHOTO' && message.purpose === 'HANDOVER_CONDITION'
      ? handoverPhotoCaption(message.caption)
      : message.kind === 'PHOTO'
        ? message.caption
        : '';

  return (
    <div
      className={classNames(
        'flex max-w-[90%] flex-col gap-1 rounded-2xl border px-3.5 py-2.5 sm:max-w-[78%]',
        isMine ? 'self-end border-transparent bg-accent text-white' : 'self-start border-line bg-card',
      )}
    >
      {!isMine && <b className="text-[13px]">{authorName}</b>}
      {message.kind === 'TEXT' ? (
        <span className="break-words whitespace-pre-line">{message.text}</span>
      ) : (
        <>
          <img src={message.imageUrl} alt={caption || 'Fotografie'} className="max-h-72 rounded-[10px] object-contain" />
          {caption && <span>{caption}</span>}
        </>
      )}
      <small className={classNames('text-xs', isMine ? 'text-white/80' : 'text-muted')}>
        {formatTimestamp(message.createdAt)}
      </small>
    </div>
  );
}
