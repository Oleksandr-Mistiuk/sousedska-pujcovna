import type { DayAvailability } from '../../types/availability.ts';
import type { IsoDate } from '../../types/common.ts';
import { classNames } from '../../utils/classNames.ts';
import { formatDayLabel } from '../../utils/date.ts';
import { DAY_STYLES, IN_RANGE_DAY_CLASS, SELECTED_DAY_CLASS } from './dayStyles.ts';

export type DaySelectionState = 'none' | 'endpoint' | 'inRange';

interface CalendarDayProps {
  date: IsoDate;
  availability: DayAvailability;
  selectionState: DaySelectionState;
  isDisabled: boolean;
  onSelect: (date: IsoDate) => void;
}

export function CalendarDay({ date, availability, selectionState, isDisabled, onSelect }: CalendarDayProps) {
  const style = DAY_STYLES[availability];
  const selectionClass =
    selectionState === 'endpoint' ? SELECTED_DAY_CLASS : selectionState === 'inRange' ? IN_RANGE_DAY_CLASS : null;

  return (
    <button
      type="button"
      disabled={isDisabled || availability === 'past'}
      aria-pressed={selectionState !== 'none'}
      aria-label={`${formatDayLabel(date)} – ${style.label}`}
      onClick={() => {
        onSelect(date);
      }}
      className={classNames(
        'aspect-square min-h-9.5 rounded-lg border p-0 text-[15px] font-semibold transition-colors disabled:cursor-default',
        selectionClass ?? style.className,
      )}
    >
      {Number(date.slice(8))}
    </button>
  );
}
