import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ActionResult } from '../../hooks/useLoanActions.ts';
import type { LoanOverview } from '../../types/loan.ts';
import { MAX_DISPUTE_TEXT_LENGTH } from '../../utils/disputePolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Modal } from '../ui/Modal.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';

interface ArbitrationDialogProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onSubmit: (statement: string) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC9 → UC10 – a party hands the dispute to an independent arbiter; the borrower states their view. */
export function ArbitrationDialog({ overview, isProcessing, onSubmit, onClose }: ArbitrationDialogProps) {
  const isBorrower = overview.side === 'BORROWER';
  const [statement, setStatement] = useState('');
  const { error, setError, handleResult } = useDialogResult(onClose);

  const submit = async () => {
    if (isBorrower && !statement.trim()) {
      setError('Uveďte prosím své stanovisko.');
      return;
    }
    handleResult(await onSubmit(statement));
  };

  return (
    <Modal
      title="Předat správci k arbitráži"
      description="Spor posoudí nezávislý správce domu. Pokud je správce účastníkem sporu a dům nemá jiného, případ převezme globální administrátor."
      onClose={onClose}
    >
      {isBorrower && (
        <TextAreaField
          label="Vaše stanovisko *"
          placeholder="Proč s navrženou srážkou nesouhlasíte"
          value={statement}
          maxLength={MAX_DISPUTE_TEXT_LENGTH}
          onChange={setStatement}
        />
      )}
      {error && (
        <Alert tone="danger" className="mt-3">
          {error}
        </Alert>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={isProcessing} onClick={() => void submit()}>
          Předat k arbitráži
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Zrušit
        </Button>
      </div>
    </Modal>
  );
}
