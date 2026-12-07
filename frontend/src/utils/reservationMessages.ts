import type { DayAvailability } from '../types/availability.ts';
import type { Feedback } from '../types/feedback.ts';
import type { IsoDate } from '../types/common.ts';
import { formatShortDate } from './date.ts';
import { formatDayCount } from './format.ts';

/** Czech feedback texts of the reservation flow (UC2). */
export const reservationMessages = {
  dayUnavailable(state: Exclude<DayAvailability, 'free' | 'past'>): Feedback {
    const messages: Record<typeof state, Feedback> = {
      ownerBlocked: { tone: 'info', message: 'V tento den má vlastník předmět blokovaný pro vlastní použití.' },
      reservedByMe: { tone: 'info', message: 'Tento termín už máte rezervovaný.' },
      booked: { tone: 'info', message: 'Tento den je již obsazen jinou výpůjčkou.' },
      temporarilyLocked: {
        tone: 'warning',
        message: 'Termín je momentálně dočasně blokován jiným zájemcem. Zkuste to prosím za několik minut.',
      },
    };
    return messages[state];
  },

  rangeContainsUnavailableDay(day: IsoDate): Feedback {
    return {
      tone: 'danger',
      message: `Vybraný interval obsahuje obsazený den (${formatShortDate(day)}). Zvolte souvislý volný termín.`,
    };
  },

  rangeTooLong(maxDays: number, selectedDays: number): Feedback {
    return {
      tone: 'danger',
      message: `Maximální délka výpůjčky tohoto předmětu je ${formatDayCount(maxDays)}. Vybrali jste ${formatDayCount(selectedDays)} – zámek nebyl aktivován.`,
    };
  },

  selectionCancelled: {
    tone: 'info',
    message: 'Výběr zrušen, dočasný zámek byl okamžitě uvolněn.',
  } satisfies Feedback,
};
