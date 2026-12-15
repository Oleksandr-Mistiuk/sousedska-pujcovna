import type { DayAvailability } from '../types/availability.ts';
import type { DateRange, IsoDate } from '../types/common.ts';
import type { Feedback } from '../types/feedback.ts';
import type { ItemIllustration, ItemStatus } from '../types/item.ts';
import { formatDateRange, formatShortDate } from './date.ts';
import type { ErrorMessageOverrides } from './errorMessages.ts';
import { formatCzk, formatDayCount } from './format.ts';
import {
  MAX_DAILY_FEE,
  MAX_OFFER_DESCRIPTION_LENGTH,
  MAX_OFFER_TITLE_LENGTH,
  MAX_PICKUP_LOCATION_LENGTH,
  OWNER_BLOCK_MAX_DAYS,
  type OfferIssue,
  type OfferLimits,
} from './offerPolicy.ts';

/* Czech texts of adding and managing own offers (UC11, UC12). */

export const OFFER_STATUS_LABELS: Record<ItemStatus, string> = {
  DRAFT: 'Koncept',
  ACTIVE: 'Aktivní',
  PAUSED: 'Pozastaveno',
};

export const ILLUSTRATION_LABELS: Record<ItemIllustration, string> = {
  box: 'Obecný předmět',
  drill: 'Vrtačka',
  ladder: 'Žebřík',
  tent: 'Stan',
  washer: 'Tlaková myčka',
  sewing: 'Šicí stroj',
  stroller: 'Kočárek',
  mower: 'Sekačka',
  projector: 'Projektor',
  saw: 'Pila',
};

/** Message shown under a form field that cannot be saved. */
export function describeOfferIssue({ field, problem }: OfferIssue, limits: OfferLimits): string {
  switch (field) {
    case 'title':
      return problem === 'REQUIRED'
        ? 'Zadejte název předmětu.'
        : `Název může mít nejvýše ${String(MAX_OFFER_TITLE_LENGTH)} znaků.`;
    case 'categoryId':
      return 'Vyberte kategorii.';
    case 'description':
      return problem === 'REQUIRED'
        ? 'Popište stav, příslušenství a instrukce k použití.'
        : `Popis může mít nejvýše ${String(MAX_OFFER_DESCRIPTION_LENGTH)} znaků.`;
    case 'pickupLocation':
      return problem === 'REQUIRED'
        ? 'Uveďte, kde si soused předmět vyzvedne.'
        : `Místo předání může mít nejvýše ${String(MAX_PICKUP_LOCATION_LENGTH)} znaků.`;
    case 'dailyFee':
      return `Zadejte poplatek jako celé číslo od 0 do ${formatCzk(MAX_DAILY_FEE)}.`;
    case 'deposit':
      return problem === 'ABOVE_HOUSE_LIMIT'
        ? `Kauce překračuje limit domu ${formatCzk(limits.maxDeposit)}.`
        : 'Zadejte kauci jako celé číslo v Kč (0 = bez kauce).';
    case 'maxLoanDays':
      return problem === 'ABOVE_HOUSE_LIMIT'
        ? `Pravidla domu povolují nejvýše ${formatDayCount(limits.maxLoanDays)}.`
        : 'Zadejte počet dní jako celé číslo (alespoň 1).';
  }
}

export const offerToasts = {
  published: 'Nabídka publikována – sousedé ji najdou v katalogu.',
  draftSaved: 'Koncept uložen – sousedé ho zatím nevidí.',
  saved: 'Změny uloženy a promítnuty do katalogu.',
  paused: 'Nabídka pozastavena – nezobrazuje se v katalogu. Domluvené výpůjčky pokračují.',
  activated: 'Nabídka je opět aktivní a v katalogu.',
  blockAdded: (range: DateRange) => `Termín ${formatDateRange(range)} je označen jako vlastní použití.`,
  blockRemoved: 'Blokace odebrána – termín je opět volný pro sousedy.',
} as const;

/** Refusals of the server worded for the owner's offer instead of a loan. */
export const OFFER_ERROR_OVERRIDES: ErrorMessageOverrides = {
  STALE_VERSION:
    'Nabídku mezitím změnil někdo jiný (třeba správce domu nebo vy v jiném okně). Načetli jsme aktuální údaje – zkontrolujte je a uložte znovu.',
  INVALID_STATE: 'Nabídka mezitím změnila stav. Údaje byly aktualizovány.',
  DATES_UNAVAILABLE:
    'Na vybrané dny už je výpůjčka nebo žádost souseda. Nejprve ji vyřiďte, nebo zvolte jiný termín. Kalendář byl aktualizován.',
  DATES_TEMPORARILY_LOCKED:
    'Některý z vybraných dnů si právě rezervuje soused (dočasný zámek). Zkuste to prosím za několik minut.',
};

/** Feedback of the owner's blocking calendar (UC12). */
export const ownerBlockMessages = {
  dayUnavailable(state: Exclude<DayAvailability, 'free' | 'past'>): Feedback {
    switch (state) {
      case 'ownerBlocked':
        return { tone: 'info', message: 'Tento den už máte blokovaný pro vlastní použití.' };
      case 'temporarilyLocked':
        return { tone: 'warning', message: 'Tento den si právě rezervuje soused. Zkuste to prosím za několik minut.' };
      case 'booked':
      case 'reservedByMe':
        return { tone: 'info', message: 'V tento den je předmět půjčený nebo na něj čeká žádost souseda.' };
    }
  },

  rangeInterrupted(day: IsoDate): Feedback {
    return {
      tone: 'danger',
      message: `Vybraný interval obsahuje obsazený den (${formatShortDate(day)}). Zvolte souvislý volný termín.`,
    };
  },

  rangeTooLong: {
    tone: 'danger',
    message: `Najednou lze blokovat nejvýše ${formatDayCount(OWNER_BLOCK_MAX_DAYS)}.`,
  } satisfies Feedback,
};
