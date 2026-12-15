import { useState } from 'react';
import { useToast } from '../../hooks/useToast.ts';
import type { ReservationLock } from '../../types/availability.ts';
import type { Item } from '../../types/item.ts';
import { countDays, formatDateRange } from '../../utils/date.ts';
import { formatCzk, formatDailyFee, formatDayCount, formatDeposit } from '../../utils/format.ts';
import { Button } from '../ui/Button.tsx';
import { SummaryList } from '../ui/SummaryList.tsx';
import { TextAreaField } from '../ui/TextAreaField.tsx';
import { LOCK_TTL_MINUTES } from '../../utils/reservationPolicy.ts';
import { LockCountdown } from './LockCountdown.tsx';

interface ReservationRequestFormProps {
  item: Item;
  lock: ReservationLock;
  remainingMs: number;
  isPending: boolean;
  onSubmit: (note: string) => Promise<unknown>;
  onCancel: () => void;
  onSimulateExpiry: () => void;
}

/** Summary of a locked range with a note for the owner; submits the loan request. */
export function ReservationRequestForm(props: ReservationRequestFormProps) {
  const { item, lock } = props;
  const [note, setNote] = useState('');
  const { showToast } = useToast();
  const days = countDays(lock);
  const totalFee = item.dailyFee * days;

  const handleSubmit = async () => {
    const loan = await props.onSubmit(note);
    if (loan) showToast('Žádost odeslána – stav „Čeká na schválení“. Vlastník obdržel notifikaci.', 'success');
  };

  return (
    <>
      <LockCountdown remainingMs={props.remainingMs} />
      <SummaryList
        className="mt-2 mb-3"
        rows={[
          { label: 'Termín', value: formatDateRange(lock) },
          { label: 'Počet dní', value: formatDayCount(days) },
          { label: 'Denní poplatek', value: formatDailyFee(item.dailyFee) },
          { label: 'Vratná kauce', value: formatDeposit(item.deposit) },
          { label: 'Celkem za výpůjčku', value: totalFee > 0 ? formatCzk(totalFee) : 'Zdarma', isTotal: true },
        ]}
      />
      {item.deposit > 0 && (
        <p className="mt-2 text-[13px] text-muted">
          Kauce se předává fyzicky vlastníkovi při převzetí (hotově nebo převodem). Po bezvadném vrácení se vrací v plné
          výši.
        </p>
      )}
      <div className="mt-3">
        <TextAreaField
          label="Zpráva pro vlastníka"
          labelNote="(nepovinné)"
          placeholder="Účel výpůjčky, navrhovaný čas vyzvednutí…"
          value={note}
          onChange={setNote}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button disabled={props.isPending} onClick={() => void handleSubmit()}>
          Odeslat žádost o výpůjčku
        </Button>
        <Button variant="secondary" disabled={props.isPending} onClick={props.onCancel}>
          Zrušit
        </Button>
      </div>
      {import.meta.env.DEV && (
        <button
          type="button"
          onClick={props.onSimulateExpiry}
          className="mt-1.5 min-h-9 py-2 text-[13px] text-muted underline"
        >
          Ukázka: simulovat vypršení {LOCK_TTL_MINUTES}minutového zámku
        </button>
      )}
    </>
  );
}
