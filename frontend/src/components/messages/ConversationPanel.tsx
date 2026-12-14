import { useState } from 'react';
import { useConversation } from '../../hooks/useConversations.ts';
import { useImageAttachment } from '../../hooks/useImageAttachment.ts';
import { useLoanActions } from '../../hooks/useLoanActions.ts';
import { useSession } from '../../hooks/useSession.ts';
import { todayIso } from '../../utils/date.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { DEFAULT_HANDOVER_TIME, suggestHandoverDate } from '../../utils/handoverPolicy.ts';
import { HandoverDialog } from '../loans/HandoverDialog.tsx';
import { Alert } from '../ui/Alert.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { ConversationHeader } from './ConversationHeader.tsx';
import { HandoverProposalForm } from './HandoverProposalForm.tsx';
import { MessageComposer } from './MessageComposer.tsx';
import { MessageList } from './MessageList.tsx';

interface ConversationPanelProps {
  loanId: string;
  /** Called after every change, e.g. to refresh the thread list. */
  onConversationChange: () => void;
}

/** Conversation of one loan with the handover agreement (UC4) and confirmation (UC5). */
export function ConversationPanel({ loanId, onConversationChange }: ConversationPanelProps) {
  const { user } = useSession();
  const chat = useConversation(loanId, onConversationChange);
  const loanActions = useLoanActions(() => {
    chat.reload();
    onConversationChange();
  });
  const photo = useImageAttachment();
  const [isProposalFormOpen, setIsProposalFormOpen] = useState(false);
  const [isHandoverDialogOpen, setIsHandoverDialogOpen] = useState(false);

  const { conversation } = chat;
  if (!conversation) {
    return chat.error === undefined ? (
      <LoadingIndicator label="Načítání konverzace…" />
    ) : (
      <Alert tone="danger" className="m-4">
        {getErrorMessage(chat.error)}
      </Alert>
    );
  }

  const { overview } = conversation;
  const { loan, item, actions } = overview;
  const today = todayIso();
  const canPropose = actions.includes('PROPOSE_HANDOVER');

  const sendPhoto = async (file: File) => {
    // On failure the attachment keeps its error, so the composer can show it.
    const imageUrl = await photo.select(file);
    if (imageUrl && (await chat.sendPhoto(imageUrl))) photo.clear();
  };

  return (
    <div className="flex min-h-140 flex-col">
      <ConversationHeader
        overview={overview}
        onConfirmHandover={() => {
          setIsHandoverDialogOpen(true);
        }}
      />
      <MessageList
        messages={conversation.messages}
        participants={conversation.participants}
        currentUserId={user.id}
        confirmableProposalId={conversation.confirmableProposalId}
        isDisabled={chat.isSending}
        onConfirmProposal={(proposalId) => void chat.confirmProposal(proposalId)}
        onCounterPropose={() => {
          setIsProposalFormOpen(true);
        }}
      />

      {!actions.includes('SEND_MESSAGE') ? (
        <p className="border-t border-line p-3.5 text-sm text-muted">
          Výpůjčka je uzavřená, konverzace slouží už jen jako záznam.
        </p>
      ) : isProposalFormOpen && canPropose ? (
        <HandoverProposalForm
          initialValue={{ date: suggestHandoverDate(loan, today), time: DEFAULT_HANDOVER_TIME, place: item.pickupLocation }}
          minDate={today}
          isSending={chat.isSending}
          onSubmit={async (input) => {
            const succeeded = await chat.proposeHandover(input);
            if (succeeded) setIsProposalFormOpen(false);
            return succeeded;
          }}
          onCancel={() => {
            setIsProposalFormOpen(false);
          }}
        />
      ) : (
        <MessageComposer
          canProposeHandover={canPropose}
          isSending={chat.isSending || photo.isProcessing}
          photoError={photo.error}
          onSendText={chat.sendText}
          onSendPhoto={(file) => void sendPhoto(file)}
          onProposeHandover={() => {
            setIsProposalFormOpen(true);
          }}
        />
      )}

      {isHandoverDialogOpen && actions.includes('CONFIRM_HANDOVER') && (
        <HandoverDialog
          overview={overview}
          isProcessing={loanActions.pendingLoanId === loan.id}
          onConfirm={(details) => loanActions.confirmHandover(loan, details)}
          onCancelLoan={() => loanActions.cancelHandover(loan)}
          onClose={() => {
            setIsHandoverDialogOpen(false);
          }}
        />
      )}
    </div>
  );
}
