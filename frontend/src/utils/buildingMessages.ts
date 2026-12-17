import type { ErrorMessageOverrides } from './errorMessages.ts';
import { formatOfferCount, pluralize } from './format.ts';

/* Czech texts of the building settings of the local administrator (UC13). */

export const buildingToasts = {
  categoryCreated: (name: string) => `Kategorie „${name}“ uložena a je ihned dostupná v katalogu.`,
  categoryDeleted: (name: string) => `Kategorie „${name}“ odstraněna.`,
  rulesPublished(adjustedOffers: number): string {
    const base = 'Pravidla publikována pro všechny obyvatele domu.';
    if (adjustedOffers === 0) return base;
    const verb = pluralize(adjustedOffers, 'byla upravena', 'byly upraveny', 'bylo upraveno');
    return `${base} ${formatOfferCount(adjustedOffers)} ${verb} podle nových limitů.`;
  },
  offerHidden: 'Nabídka skryta z katalogu. Vlastník uvidí důvod v Mých nabídkách.',
  offerRestored: 'Nabídka je opět v katalogu.',
} as const;

/** Refusals of the server worded for the administrator's screens. */
export const BUILDING_ERROR_OVERRIDES: ErrorMessageOverrides = {
  STALE_VERSION:
    'Údaje mezitím změnil někdo jiný (vlastník nabídky nebo jiný správce). Načetli jsme aktuální stav – akci případně zopakujte.',
  INVALID_STATE: 'Nabídka mezitím změnila stav. Údaje byly aktualizovány.',
  NOT_FOUND: 'Záznam mezitím zmizel (třeba ho smazal jiný správce). Seznam byl aktualizován.',
};
