import type { DayAvailability } from '../../types/availability.ts';
import { classNames } from '../../utils/classNames.ts';
import { capitalize } from '../../utils/format.ts';
import { DAY_STYLES, SELECTED_DAY_CLASS } from './dayStyles.ts';

const LEGEND_STATES: readonly Exclude<DayAvailability, 'past'>[] = [
  'free',
  'booked',
  'ownerBlocked',
  'temporarilyLocked',
  'reservedByMe',
];

const LEGEND_ENTRIES = [
  { key: 'selected', label: 'Výběr', className: SELECTED_DAY_CLASS },
  ...LEGEND_STATES.map((state) => ({
    key: state,
    label: capitalize(DAY_STYLES[state].label),
    className: DAY_STYLES[state].className,
  })),
];

export function CalendarLegend() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-muted">
      {LEGEND_ENTRIES.map((entry) => (
        <li key={entry.key} className="inline-flex items-center gap-1.5">
          <i aria-hidden="true" className={classNames('inline-block size-3.5 rounded border', entry.className)} />
          {entry.label}
        </li>
      ))}
    </ul>
  );
}
