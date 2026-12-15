import type { BuildingCategory, CatalogFilters, CatalogItem, Item } from '../../../types/item.ts';
import { normalizeForComparison } from '../../../utils/format.ts';
import { findUser, requireResident, toSummary } from './access.ts';
import { runningLoan } from './availability.ts';
import { categoriesOf, findCatalogItem, isListed, toBuildingCategory } from './offers.ts';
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

const COMPARATORS: Record<CatalogFilters['sort'], (a: CatalogItem, b: CatalogItem) => number> = {
  newest: (a, b) => b.item.createdAt.localeCompare(a.item.createdAt),
  cheapest: (a, b) => a.item.dailyFee - b.item.dailyFee || a.item.deposit - b.item.deposit,
  alphabetical: (a, b) => a.item.title.localeCompare(b.item.title, 'cs'),
};

export const catalogApi = {
  /** Categories of the building, with the deposits recommended for the offer form (UC11). */
  listCategories(): BuildingCategory[] {
    return categoriesOf(requireResident().buildingId).map(toBuildingCategory);
  },

  listCatalog(filters: CatalogFilters): CatalogItem[] {
    const resident = requireResident();
    const query = normalizeForComparison(filters.query.trim());

    return state.db.items
      .filter((item) => item.buildingId === resident.buildingId && isListed(item))
      .filter((item) => filters.categoryId === null || item.category.id === filters.categoryId)
      .filter(
        (item) =>
          query === '' ||
          normalizeForComparison(`${item.title} ${item.category.name} ${item.description}`).includes(query),
      )
      .map(toCatalogItem)
      .filter((entry) => !filters.onlyAvailableNow || entry.borrowedUntil === null)
      .sort(COMPARATORS[filters.sort]);
  },

  getCatalogItem(itemId: string): CatalogItem {
    return toCatalogItem(findCatalogItem(itemId));
  },
};
