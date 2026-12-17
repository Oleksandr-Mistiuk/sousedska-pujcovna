import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../../types/message.ts';
import type { UserSummary } from '../../types/user.ts';
import { HandoverProposalCard } from './HandoverProposalCard.tsx';
import { MessageBubble } from './MessageBubble.tsx';
import { SystemMessageLine } from './SystemMessageLine.tsx';

interface MessageListProps {
  messages: ChatMessage[];
  participants: UserSummary[];
  currentUserId: string;
  confirmableProposalId: string | null;
  isDisabled: boolean;
  onConfirmProposal: (proposalId: string) => void;
  onCounterPropose: () => void;
}

export function MessageList(props: MessageListProps) {
  const { messages } = props;
  const listRef = useRef<HTMLDivElement>(null);
  const authorName = (userId: string) =>
    props.participants.find((participant) => participant.id === userId)?.fullName ?? 'Soused';

  // Keep the newest message in view whenever one arrives.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  return (
    <div
      ref={listRef}
      role="log"
      aria-label="Zprávy"
      className="flex max-h-125 min-h-60 flex-1 flex-col gap-2.5 overflow-auto bg-surface p-4"
    >
      {messages.map((message) => {
        switch (message.kind) {
          case 'SYSTEM':
            return <SystemMessageLine key={message.id} message={message} />;
          case 'HANDOVER_PROPOSAL':
            return (
              <HandoverProposalCard
                key={message.id}
                proposal={message}
                authorName={authorName(message.authorId)}
                canRespond={message.id === props.confirmableProposalId}
                isDisabled={props.isDisabled}
                onConfirm={() => {
                  props.onConfirmProposal(message.id);
                }}
                onCounterPropose={props.onCounterPropose}
              />
            );
          case 'TEXT':
          case 'PHOTO':
            return (
              <MessageBubble
                key={message.id}
                message={message}
                authorName={authorName(message.authorId)}
                isMine={message.authorId === props.currentUserId}
              />
            );
        }
      })}
    </div>
  );
}
