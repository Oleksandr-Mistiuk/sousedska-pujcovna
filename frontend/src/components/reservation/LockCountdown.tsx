import { formatCountdown } from '../../utils/date.ts';
import { Icon } from '../ui/Icon.tsx';

/** Visible TTL of the temporary reservation lock. */
export function LockCountdown({ remainingMs }: { remainingMs: number }) {
  return (
    <div className="mb-3 flex items-center gap-2.5 rounded-[10px] bg-warning-soft px-3.5 py-2.5 text-sm text-warning-ink">
      <Icon name="clock" />
      <span>
        Termín je pro vás dočasně blokován. Žádost odešlete do{' '}
        <b className="text-[17px] tabular-nums" role="timer">
          {formatCountdown(remainingMs)}
        </b>
      </span>
    </div>
  );
}
