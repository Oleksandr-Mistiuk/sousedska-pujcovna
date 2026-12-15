import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import type { ReturnDetails } from '../../hooks/useLoanActions.ts';
import type { ActionResult } from '../../types/feedback.ts';
import type { LoanOverview } from '../../types/loan.ts';
import { formatCzk } from '../../utils/format.ts';
import { returnChecklistError } from '../../utils/loanMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Checkbox } from '../ui/Checkbox.tsx';
import { Modal } from '../ui/Modal.tsx';

interface ReturnDialogProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onConfirm: (details: ReturnDetails) => Promise<ActionResult>;
  /** After a successful return – the owner goes on to rate the borrower. */
  onReturned: () => void;
  /** The owner found a problem – the damage report replaces this dialog. */
  onReportProblem: () => void;
  onClose: () => void;
}

/** UC7 – the owner confirms the item came back in order and the whole deposit was returned. */
export function ReturnDialog(props: ReturnDialogProps) {
  const { overview, isProcessing, onConfirm, onReturned, onReportProblem, onClose } = props;
  const { loan, item, counterpart, actions } = overview;
  const hasDeposit = loan.deposit > 0;
  const [conditionConfirmed, setConditionConfirmed] = useState(false);
  const [depositReturned, setDepositReturned] = useState(false);
  const { error, setError, handleResult } = useDialogResult(onReturned);

  const confirm = async () => {
    if (!conditionConfirmed || (hasDeposit && !depositReturned)) {
      setError(returnChecklistError(hasDeposit));
      return;
    }
    handleResult(await onConfirm({ conditionConfirmed, depositReturned: hasDeposit && depositReturned }));
  };

  return (
    <Modal title="Potvrdit vrácení" description={`${item.title} od ${counterpart.fullName}`} onClose={onClose}>
      <div className="flex flex-col">
        <Checkbox
          label="Předmět je v bezvadném stavu odpovídajícím běžnému opotřebení"
          isChecked={conditionConfirmed}
          onChange={setConditionConfirmed}
        />
        {hasDeposit && (
          <Checkbox
            label={`Vrátil(a) jsem kauci ${formatCzk(loan.deposit)} v plné výši`}
            isChecked={depositReturned}
            onChange={setDepositReturned}
          />
        )}
      </div>
      {error && (
        <Alert tone="danger" className="my-3">
          {error}
        </Alert>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button disabled={isProcessing} onClick={() => void confirm()}>
          Potvrdit vrácení
        </Button>
        {actions.includes('REPORT_PROBLEM') && (
          <Button variant="danger" disabled={isProcessing} onClick={onReportProblem}>
            Zjistil(a) jsem vadu
          </Button>
        )}
      </div>
    </Modal>
  );
}
