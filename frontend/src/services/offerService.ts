import type { DateRange } from '../types/common.ts';
import type { CreateOfferInput, Item, ItemVersionInput, OwnOffer, UpdateOfferInput } from '../types/item.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/*
 * Own offers of the signed-in resident (UC11, UC12).
 * Changes of an offer send `expectedVersion`; the server answers 409 STALE_VERSION when the offer
 * changed meanwhile (e.g. an administrator hid it or the house rules lowered its limits).
 */

/** API: GET /api/me/offers */
export function getMyOffers(): Promise<OwnOffer[]> {
  return mockRequest(() => mockServer.listMyOffers());
}

/** API: GET /api/me/offers/:itemId – owner only. */
export function getMyOffer(itemId: string): Promise<OwnOffer> {
  return mockRequest(() => mockServer.getMyOffer(itemId));
}

/**
 * API: POST /api/items  body: CreateOfferInput
 * 422 VALIDATION_FAILED / HOUSE_RULES_EXCEEDED, 409 CATEGORY_REMOVED when the category was deleted meanwhile.
 */
export function createOffer(input: CreateOfferInput): Promise<Item> {
  return mockRequest(() => mockServer.createOffer(input));
}

/** API: PUT /api/items/:itemId  body: UpdateOfferInput – owner only; 409 STALE_VERSION. */
export function updateOffer(itemId: string, input: UpdateOfferInput): Promise<Item> {
  return mockRequest(() => mockServer.updateOffer(itemId, input));
}

/** API: POST /api/items/:itemId/pause  body: { expectedVersion } – owner only. */
export function pauseOffer(itemId: string, input: ItemVersionInput): Promise<Item> {
  return mockRequest(() => mockServer.pauseOffer(itemId, input));
}

/** API: POST /api/items/:itemId/activate  body: { expectedVersion } – owner only. */
export function activateOffer(itemId: string, input: ItemVersionInput): Promise<Item> {
  return mockRequest(() => mockServer.activateOffer(itemId, input));
}

/**
 * API: POST /api/items/:itemId/owner-blocks  body: { from, to } – owner only.
 * 409 DATES_UNAVAILABLE when a loan or request occupies a day, DATES_TEMPORARILY_LOCKED during a neighbour's TTL lock.
 */
export function addOwnerBlock(itemId: string, range: DateRange): Promise<Item> {
  return mockRequest(() => mockServer.addOwnerBlock(itemId, range));
}

/** API: DELETE /api/items/:itemId/owner-blocks/:blockId – owner only, idempotent. */
export function removeOwnerBlock(itemId: string, blockId: string): Promise<Item> {
  return mockRequest(() => mockServer.removeOwnerBlock(itemId, blockId));
}
