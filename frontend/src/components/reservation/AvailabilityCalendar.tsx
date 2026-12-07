import type { ItemAvailability } from '../../types/availability.ts';
import type { IsoDate } from '../../types/common.ts';
import type { DateSelection } from '../../hooks/useReservationLock.ts';
import { buildMonthGrid, formatMonth, WEEKDAY_SHORT_NAMES, type CalendarMonth } from '../../utils/date.ts';
import { Icon } from '../ui/Icon.tsx';
import { CalendarDay, type DaySelectionState } from './CalendarDay.tsx';
import { CalendarLegend } from './CalendarLegend.tsx';

interface AvailabilityCalendarProps {
  month: CalendarMonth;
  days: ItemAvailability['days'];
  selection: DateSelection | null;
  canGoToPreviousMonth: boolean;
  canGoToNextMonth: boolean;
  isDisabled: boolean;
  onMonthChange: (delta: number) => void;
  onSelectDay: (date: IsoDate) => void;
}

function selectionStateOf(date: IsoDate, selection: DateSelection | null): DaySelectionState {
  if (!selection) return 'none';
  if (date === selection.from || date === selection.to) return 'endpoint';
  if (selection.to !== null && date > selection.from && date < selection.to) return 'inRange';
  return 'none';
}

const NAV_BUTTON_CLASS =
  'grid size-10 place-items-center rounded-[10px] border border-line bg-page disabled:cursor-default disabled:opacity-35';

export function AvailabilityCalendar(props: AvailabilityCalendarProps) {
  const { month, days, selection } = props;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          aria-label="Předchozí měsíc"
          disabled={!props.canGoToPreviousMonth}
          onClick={() => {
            props.onMonthChange(-1);
          }}
          className={NAV_BUTTON_CLASS}
        >
          <Icon name="chevronLeft" />
        </button>
        <strong aria-live="polite">{formatMonth(month)}</strong>
        <button
          type="button"
          aria-label="Další měsíc"
          disabled={!props.canGoToNextMonth}
          onClick={() => {
            props.onMonthChange(1);
          }}
          className={NAV_BUTTON_CLASS}
        >
          <Icon name="chevronRight" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_SHORT_NAMES.map((weekday) => (
          <b key={weekday} className="py-1 text-center text-xs font-semibold text-muted">
            {weekday}
          </b>
        ))}
        {buildMonthGrid(month).map((date, index) =>
          date === null ? (
            <span key={`blank-${String(index)}`} />
          ) : (
            <CalendarDay
              key={date}
              date={date}
              availability={days[date] ?? 'past'}
              selectionState={selectionStateOf(date, selection)}
              isDisabled={props.isDisabled}
              onSelect={props.onSelectDay}
            />
          ),
        )}
      </div>

      <CalendarLegend />
    </div>
  );
}
