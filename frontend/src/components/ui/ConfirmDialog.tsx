import type { ReactNode } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ActionResult } from '../../types/feedback.ts';
import { Alert } from './Alert.tsx';
import { Button } from './Button.tsx';
import { Modal } from './Modal.tsx';

interface ConfirmDialogProps {
  title: string;
  description: string;
  children: ReactNode;
  confirmLabel: string;
  isProcessing: boolean;
  onConfirm: () => Promise<ActionResult>;
  onClose: () => void;
}

/** Confirmation of a consequential step; a refusal of the server stays visible inside the dialog. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { title, description, children, confirmLabel, isProcessing, onConfirm, onClose } = props;
  const { error, handleResult } = useDialogResult(onClose);

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="flex flex-col gap-3">
        {children}
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="danger"
            disabled={isProcessing}
            onClick={() => {
              void onConfirm().then(handleResult);
            }}
          >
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
