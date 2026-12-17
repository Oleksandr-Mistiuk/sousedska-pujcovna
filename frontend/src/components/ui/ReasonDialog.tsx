import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ActionResult } from '../../types/feedback.ts';
import { Alert } from './Alert.tsx';
import { Button } from './Button.tsx';
import { Modal } from './Modal.tsx';
import { TextAreaField } from './TextAreaField.tsx';

interface ReasonDialogProps {
  title: string;
  /** Who or what the decision is about. */
  description: string;
  label: string;
  placeholder: string;
  hint: string;
  /** Shown when the field is left empty. */
  missingReasonMessage: string;
  confirmLabel: string;
  maxLength: number;
  isProcessing: boolean;
  onConfirm: (reason: string) => Promise<ActionResult>;
  onClose: () => void;
}

/** A refusing decision (rejecting, hiding) that must be justified to the person it concerns. */
export function ReasonDialog(props: ReasonDialogProps) {
  const { title, description, label, placeholder, hint, missingReasonMessage, confirmLabel, maxLength } = props;
  const { isProcessing, onConfirm, onClose } = props;
  const [reason, setReason] = useState('');
  const { error, setError, handleResult } = useDialogResult(onClose);

  const submit = async () => {
    if (reason.trim() === '') {
      setError(missingReasonMessage);
      return;
    }
    handleResult(await onConfirm(reason));
  };

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <TextAreaField
          label={label}
          placeholder={placeholder}
          value={reason}
          maxLength={maxLength}
          hint={hint}
          onChange={setReason}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" disabled={isProcessing} onClick={() => void submit()}>
            {confirmLabel}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Zrušit
          </Button>
        </div>
      </div>
    </Modal>
  );
}
