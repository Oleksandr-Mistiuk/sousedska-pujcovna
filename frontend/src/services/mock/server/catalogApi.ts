import type { CatalogFilters, CatalogItem, Category, Item } from '../../../types/item.ts';
import { findUser, findVisibleItem, requireResident, toSummary } from './access.ts';
import { runningLoan } from './availability.ts';
import { state } from './serverState.ts';

/* UC1 – catalog of the building. */

function toCatalogItem(item: Item): CatalogItem {
  return {
    item,
    owner: toSummary(findUser(item.ownerId)),
    borrowedUntil: runningLoan(item)?.to ?? null,
    isOwnedByCurrentUser: item.ownerId === state.currentUserId,
  };
}

/** Removes diacritics and case so "vrtacka" matches "Vrtačka". */
function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

const COMPARATORS: Record<CatalogFilters['sort'], (a: CatalogItem, b: CatalogItem) => number> = {
  newest: (a, b) => b.item.createdAt.localeCompare(a.item.createdAt),
  cheapest: (a, b) => a.item.dailyFee - b.item.dailyFee || a.item.deposit - b.item.deposit,
  alphabetical: (a, b) => a.item.title.localeCompare(b.item.title, 'cs'),
};

export const catalogApi = {
  listCategories(): Category[] {
    requireResident();
    return state.db.categories;
  },

  listCatalog(filters: CatalogFilters): CatalogItem[] {
    const resident = requireResident();
    const query = normalizeForSearch(filters.query.trim());

    return state.db.items
      .filter((item) => item.buildingId === resident.buildingId && item.status === 'ACTIVE')
      .filter((item) => filters.categoryId === null || item.category.id === filters.categoryId)
      .filter(
        (item) =>
          query === '' ||
          normalizeForSearch(`${item.title} ${item.category.name} ${item.description}`).includes(query),
      )
      .map(toCatalogItem)
      .filter((entry) => !filters.onlyAvailableNow || entry.borrowedUntil === null)
      .sort(COMPARATORS[filters.sort]);
  },

  getCatalogItem(itemId: string): CatalogItem {
    return toCatalogItem(findVisibleItem(itemId));
  },
};
