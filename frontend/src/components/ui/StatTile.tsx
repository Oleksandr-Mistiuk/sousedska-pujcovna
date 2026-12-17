import { classNames } from '../../utils/classNames.ts';

interface StatTileProps {
  label: string;
  value: string;
  /** Draws attention to a number that needs action (e.g. escalated disputes). */
  isAlert?: boolean;
}

/** One key figure: a big number with its label underneath. */
export function StatTile({ label, value, isAlert = false }: StatTileProps) {
  return (
    <div className="rounded-2xl border border-line bg-card px-4.5 py-4">
      <b className={classNames('block text-[28px] leading-tight font-extrabold', isAlert ? 'text-danger-ink' : 'text-ink')}>
        {value}
      </b>
      <span className="text-[14px] text-muted">{label}</span>
    </div>
  );
}
