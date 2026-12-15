import type { HouseRules } from '../../../types/houseRules.ts';
import type { BuildingCategory, Category, Item, OfferInput } from '../../../types/item.ts';
import { findOfferIssues, isItemIllustration, type OfferCompleteness } from '../../../utils/offerPolicy.ts';
import type { StoredCategory } from '../mockData.ts';
import { findVisibleItem, requireResident, type Resident } from './access.ts';
import { requireImageDataUrl } from './inputValidation.ts';
import { conflict, forbidden, invalidInput, notFound } from './serverErrors.ts';
import { state } from './serverState.ts';

/* Shared rules of offers (UC11–UC13): catalog visibility, ownership and the limits of the house rules. */

/** An offer neighbours can find and reserve: published by its owner and not hidden by an administrator. */
export function isListed(item: Item): boolean {
  return item.status === 'ACTIVE' && item.moderation === null;
}

/**
 * Item as other residents may see it. Drafts and hidden offers exist only for their owner,
 * so a neighbour gets 404 just like for an item of another building.
 */
export function findCatalogItem(itemId: string): Item {
  const resident = requireResident();
  const item = findVisibleItem(itemId);
  const isPrivate = item.status === 'DRAFT' || item.moderation !== null;
  if (isPrivate && item.ownerId !== resident.id) throw notFound();
  return item;
}

export interface OwnedItem {
  item: Item;
  owner: Resident;
}

/** Only the owner manages an offer; drafts of other residents stay invisible (404). */
export function requireOwnedItem(itemId: string): OwnedItem {
  const owner = requireResident();
  const item = findCatalogItem(itemId);
  if (item.ownerId !== owner.id) throw forbidden('Only the owner can manage the offer');
  return { item, owner };
}

export function houseRulesOf(buildingId: string): HouseRules {
  const rules = state.db.houseRules.find((candidate) => candidate.buildingId === buildingId);
  if (!rules) throw notFound();
  return rules;
}

export function categoriesOf(buildingId: string): StoredCategory[] {
  return state.db.categories.filter((category) => category.buildingId === buildingId);
}

/** Public part of a category that an item keeps. */
export function toCategory({ id, name, tone }: StoredCategory): Category {
  return { id, name, tone };
}

export function toBuildingCategory({ id, name, tone, recommendedMaxDeposit }: StoredCategory): BuildingCategory {
  return { id, name, tone, recommendedMaxDeposit };
}

/** Item fields an owner sets in the offer form. */
export type OfferAttributes = Pick<
  Item,
  | 'title'
  | 'description'
  | 'category'
  | 'illustration'
  | 'imageUrl'
  | 'dailyFee'
  | 'deposit'
  | 'maxLoanDays'
  | 'pickupLocation'
>;

/**
 * Validates the form against the policy shared with the UI and the house rules of the building.
 * A category deleted meanwhile is a conflict, not a validation error – the owner's list was outdated.
 */
export function toOfferAttributes(input: OfferInput, buildingId: string, completeness: OfferCompleteness): OfferAttributes {
  const issues = findOfferIssues(input, houseRulesOf(buildingId), completeness);
  if (issues.some((issue) => issue.problem !== 'ABOVE_HOUSE_LIMIT') || !isItemIllustration(input.illustration)) {
    throw invalidInput('Offer is incomplete or invalid');
  }
  if (issues.length > 0) throw invalidInput('Offer exceeds the house rules', 'HOUSE_RULES_EXCEEDED');

  const category = categoriesOf(buildingId).find((candidate) => candidate.id === input.categoryId);
  if (!category) throw conflict('CATEGORY_REMOVED', 'Category does not exist');

  return {
    title: input.title.trim(),
    description: input.description.trim(),
    pickupLocation: input.pickupLocation.trim(),
    category: toCategory(category),
    illustration: input.illustration,
    imageUrl: input.imageUrl === null ? null : requireImageDataUrl(input.imageUrl),
    dailyFee: input.dailyFee,
    deposit: input.deposit,
    maxLoanDays: input.maxLoanDays,
  };
}

/** Values of a published offer that the new house rules no longer allow, lowered to the limits. */
export function adjustmentsToRules(item: Item, rules: Pick<HouseRules, 'maxLoanDays' | 'maxDeposit'>): Partial<Item> | null {
  if (item.status === 'DRAFT') return null;
  const changes: Partial<Item> = {};
  if (item.maxLoanDays > rules.maxLoanDays) changes.maxLoanDays = rules.maxLoanDays;
  if (item.deposit > rules.maxDeposit) changes.deposit = rules.maxDeposit;
  return Object.keys(changes).length > 0 ? changes : null;
}
