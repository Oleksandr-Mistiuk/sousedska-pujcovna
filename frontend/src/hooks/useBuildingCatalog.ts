import {
  createCategory,
  deleteCategory,
  getHouseRules,
  getManagedCategories,
  getModeratedOffers,
  hideOffer,
  publishHouseRules,
  restoreOffer,
} from '../services/buildingService.ts';
import type { HouseRulesInput } from '../types/houseRules.ts';
import type { BuildingCategory, CategoryInput, Item } from '../types/item.ts';
import { BUILDING_ERROR_OVERRIDES, buildingToasts } from '../utils/buildingMessages.ts';
import { useActionRunner } from './useActionRunner.ts';
import { useAsyncData } from './useAsyncData.ts';

/* Building settings of the local administrator (UC13). Every change reloads the list it belongs to. */

export function useManagedCategories() {
  const categories = useAsyncData(getManagedCategories);
  const { pendingId, run, reportFailure } = useActionRunner(categories.reload, BUILDING_ERROR_OVERRIDES);
  return {
    categories,
    pendingCategoryId: pendingId,
    create: (input: CategoryInput) =>
      run('new-category', () => createCategory(input), (category) => buildingToasts.categoryCreated(category.name)),
    remove: async (category: BuildingCategory) => {
      reportFailure(await run(category.id, () => deleteCategory(category.id), buildingToasts.categoryDeleted(category.name)));
    },
  };
}

export function useHouseRulesEditor() {
  const rules = useAsyncData(getHouseRules);
  const { pendingId, run } = useActionRunner(rules.reload, BUILDING_ERROR_OVERRIDES);
  return {
    rules,
    isPublishing: pendingId !== null,
    publish: (input: HouseRulesInput) =>
      run('house-rules', () => publishHouseRules(input), (result) => buildingToasts.rulesPublished(result.adjustedOffers)),
  };
}

export function useModeration() {
  const offers = useAsyncData(getModeratedOffers);
  const { pendingId, run, reportFailure } = useActionRunner(offers.reload, BUILDING_ERROR_OVERRIDES);
  return {
    offers,
    pendingItemId: pendingId,
    hide: (item: Item, reason: string) =>
      run(item.id, () => hideOffer(item.id, { expectedVersion: item.version, reason }), buildingToasts.offerHidden),
    restore: async (item: Item) => {
      reportFailure(
        await run(item.id, () => restoreOffer(item.id, { expectedVersion: item.version }), buildingToasts.offerRestored),
      );
    },
  };
}
