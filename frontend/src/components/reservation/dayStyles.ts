import type { DayAvailability } from '../../types/availability.ts';

interface DayStyle {
  /** Czech label for screen readers and the legend. */
  label: string;
  className: string;
}

/** Visual style of each calendar day state; shared by the calendar and its legend. */
export const DAY_STYLES: Record<DayAvailability, DayStyle> = {
  free: { label: 'volno', className: 'border-line bg-page hover:border-primary' },
  past: { label: 'minulý den', className: 'border-transparent bg-transparent opacity-35' },
  booked: { label: 'obsazeno', className: 'border-transparent bg-surface text-muted line-through' },
  reservedByMe: { label: 'vaše rezervace', className: 'border-transparent bg-info-soft text-info-ink' },
  ownerBlocked: {
    label: 'vlastní použití',
    className:
      'border-line text-muted bg-[repeating-linear-gradient(135deg,var(--color-surface)_0_5px,var(--color-page)_5px_10px)]',
  },
  temporarilyLocked: {
    label: 'dočasně blokováno',
    className: 'border-dashed border-warning-ink bg-warning-soft text-warning-ink',
  },
};

export const SELECTED_DAY_CLASS = 'border-primary bg-primary text-white';
export const IN_RANGE_DAY_CLASS = 'border-transparent bg-primary-soft text-primary-ink';
