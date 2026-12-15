import type { HouseRules, HouseRulesInput, HouseRulesPublication } from '../types/houseRules.ts';
import type {
  BuildingCategory,
  CategoryInput,
  HideOfferInput,
  Item,
  ItemVersionInput,
  ManagedCategory,
  ModeratedOffer,
} from '../types/item.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/* House rules for every resident; categories and moderation for the local administrator (UC13). */

/** API: GET /api/building/rules */
export function getHouseRules(): Promise<HouseRules> {
  return mockRequest(() => mockServer.getHouseRules());
}

/**
 * API: PUT /api/building/rules  body: HouseRulesInput – local administrator; 409 STALE_VERSION.
 * Published offers above the new limits are lowered in the same transaction.
 */
export function publishHouseRules(input: HouseRulesInput): Promise<HouseRulesPublication> {
  return mockRequest(() => mockServer.publishHouseRules(input));
}

/** API: GET /api/building/categories – local administrator. */
export function getManagedCategories(): Promise<ManagedCategory[]> {
  return mockRequest(() => mockServer.listManagedCategories());
}

/** API: POST /api/building/categories  body: CategoryInput – 409 CATEGORY_EXISTS. */
export function createCategory(input: CategoryInput): Promise<BuildingCategory> {
  return mockRequest(() => mockServer.createCategory(input));
}

/** API: DELETE /api/building/categories/:categoryId – 409 CATEGORY_NOT_EMPTY. */
export function deleteCategory(categoryId: string): Promise<void> {
  return mockRequest(() => {
    mockServer.deleteCategory(categoryId);
  });
}

/** API: GET /api/building/offers – published offers of the building, local administrator. */
export function getModeratedOffers(): Promise<ModeratedOffer[]> {
  return mockRequest(() => mockServer.listModeratedOffers());
}

/** API: POST /api/building/offers/:itemId/hide  body: HideOfferInput – 409 STALE_VERSION. */
export function hideOffer(itemId: string, input: HideOfferInput): Promise<Item> {
  return mockRequest(() => mockServer.hideOffer(itemId, input));
}

/** API: POST /api/building/offers/:itemId/restore  body: { expectedVersion } */
export function restoreOffer(itemId: string, input: ItemVersionInput): Promise<Item> {
  return mockRequest(() => mockServer.restoreOffer(itemId, input));
}
