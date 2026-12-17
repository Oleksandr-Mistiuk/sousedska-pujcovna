import { useState, type SubmitEvent } from 'react';
import { MAX_MESSAGE_LENGTH } from '../../utils/conversationPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { ImagePickerButton } from '../ui/ImagePickerButton.tsx';

interface MessageComposerProps {
  canProposeHandover: boolean;
  isSending: boolean;
  photoError: string | null;
  /** Resolves to `true` when the message was delivered. */
  onSendText: (text: string) => Promise<boolean>;
  onSendPhoto: (file: File) => void;
  onProposeHandover: () => void;
}

export function MessageComposer(props: MessageComposerProps) {
  const [text, setText] = useState('');

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (text.trim() === '') return;
    if (await props.onSendText(text)) setText('');
  };

  return (
    <div className="border-t border-line p-3">
      {props.photoError && (
        <Alert tone="danger" className="mb-2">
          {props.photoError}
        </Alert>
      )}
      <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-wrap items-center gap-2">
        <ImagePickerButton label="Přiložit fotografii" isDisabled={props.isSending} onSelect={props.onSendPhoto}>
          <Icon name="paperclip" />
        </ImagePickerButton>
        <input
          type="text"
          aria-label="Zpráva"
          placeholder="Napište zprávu…"
          autoComplete="off"
          maxLength={MAX_MESSAGE_LENGTH}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
          className="min-h-11 min-w-40 flex-1 rounded-[10px] border border-line bg-page px-3 py-2"
        />
        <Button type="submit" disabled={props.isSending || text.trim() === ''}>
          Odeslat
        </Button>
        {props.canProposeHandover && (
          <Button variant="secondary" onClick={props.onProposeHandover}>
            Navrhnout předání
          </Button>
        )}
      </form>
    </div>
  );
}
