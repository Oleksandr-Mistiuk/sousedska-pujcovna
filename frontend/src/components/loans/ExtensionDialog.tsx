import { useState } from 'react';
import { useDialogResult } from '../../hooks/useDialogResult.ts';
import { useExtensionOptions } from '../../hooks/useExtensionOptions.ts';
import type { ActionResult } from '../../hooks/useLoanActions.ts';
import type { LoanOverview } from '../../types/loan.ts';
import { formatDate, formatDateWithWeekday } from '../../utils/date.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { MAX_EXTENSION_REASON_LENGTH } from '../../utils/extensionPolicy.ts';
import { describeExtensionOption } from '../../utils/loanMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { Modal } from '../ui/Modal.tsx';
import { Select } from '../ui/Select.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';

interface ExtensionDialogProps {
  overview: LoanOverview;
  isProcessing: boolean;
  onSubmit: (to: string, reason: string) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC6 – the borrower picks a later return date; the server says which days are still free. */
export function ExtensionDialog({ overview, isProcessing, onSubmit, onClose }: ExtensionDialogProps) {
  const { loan, item } = overview;
  const options = useExtensionOptions(loan.id);
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const { error, setError, handleResult } = useDialogResult(onClose);

  const available = options.data?.filter((option) => option.blockedBy === null) ?? [];
  const date = chosenDate ?? available[0]?.date ?? null;
  const isNextDayTaken = options.data?.[0]?.blockedBy !== null && options.data?.[0]?.blockedBy !== 'MAX_DURATION';

  const submit = async () => {
    if (date === null) return;
    if (!reason.trim()) {
      setError('Uveďte prosím stručné odůvodnění.');
      return;
    }
    handleResult(await onSubmit(date, reason));
  };

  return (
    <Modal
      title="Žádost o prodloužení"
      description={`${item.title} · současný termín vrácení ${formatDate(loan.to)}`}
      onClose={onClose}
    >
      {options.error !== undefined && <Alert tone="danger">{getErrorMessage(options.error)}</Alert>}
      {!options.data && options.error === undefined && <LoadingIndicator label="Ověřujeme volné dny…" />}

      {options.data && available.length === 0 && (
        <>
          <Alert tone="danger" className="mb-3">
            {isNextDayTaken
              ? 'Předmět nelze prodloužit, navazující termín je už obsazený. Vraťte jej prosím v původním termínu.'
              : 'Předmět nelze prodloužit – výpůjčka už má maximální povolenou délku.'}
          </Alert>
          <Button variant="secondary" onClick={onClose}>
            Rozumím
          </Button>
        </>
      )}

      {options.data && date !== null && (
        <div className="flex flex-col gap-3">
          <Select
            label="Nové datum vrácení"
            isLabelVisible
            value={date}
            options={options.data.map((option) => ({
              value: option.date,
              label: describeExtensionOption(
                formatDateWithWeekday(option.date),
                option.totalDays,
                option.totalFee,
                option.blockedBy,
              ),
              isDisabled: option.blockedBy !== null,
            }))}
            onChange={setChosenDate}
          />
          <TextAreaField
            label="Stručné odůvodnění *"
            placeholder="Např. nestihl jsem dokončit práci na balkoně"
            value={reason}
            maxLength={MAX_EXTENSION_REASON_LENGTH}
            onChange={setReason}
          />
          {error && <Alert tone="danger">{error}</Alert>}
          <p className="text-[13px] text-muted">Kauce se nemění, celkový poplatek se přepočítá.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={isProcessing} onClick={() => void submit()}>
              Odeslat žádost
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Zrušit
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
