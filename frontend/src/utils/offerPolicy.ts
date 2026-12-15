import type { HouseRules } from '../types/houseRules.ts';
import type { ItemIllustration, OfferInput } from '../types/item.ts';

/* Rules of adding and managing an offer (UC11, UC12), shared by the offer form and the (mock) server. */

export const MAX_OFFER_TITLE_LENGTH = 80;
export const MAX_OFFER_DESCRIPTION_LENGTH = 1000;
export const MAX_PICKUP_LOCATION_LENGTH = 80;
export const MAX_DAILY_FEE = 2000;

/** Longest range an owner can block for personal use at once. */
export const OWNER_BLOCK_MAX_DAYS = 60;

/** Loan length preselected for a new offer, unless the house rules allow less. */
export const DEFAULT_MAX_LOAN_DAYS = 7;

/** Built-in drawings an owner can pick when the offer has no photo. */
export const ITEM_ILLUSTRATIONS: readonly ItemIllustration[] = [
  'box',
  'drill',
  'ladder',
  'tent',
  'washer',
  'sewing',
  'stroller',
  'mower',
  'projector',
  'saw',
];

export function isItemIllustration(value: string): value is ItemIllustration {
  return ITEM_ILLUSTRATIONS.some((illustration) => illustration === value);
}

/** A draft is private and may be incomplete; a published offer must be complete and within the house rules. */
export type OfferCompleteness = 'DRAFT' | 'PUBLISHED';

export type OfferField = Exclude<keyof OfferInput, 'illustration' | 'imageUrl'>;

export type OfferProblem = 'REQUIRED' | 'TOO_LONG' | 'INVALID_NUMBER' | 'ABOVE_HOUSE_LIMIT';

export interface OfferIssue {
  field: OfferField;
  problem: OfferProblem;
}

export type OfferLimits = Pick<HouseRules, 'maxLoanDays' | 'maxDeposit'>;

function isWholeNumberBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

function textIssue(field: OfferField, value: string, maxLength: number, isRequired: boolean): OfferIssue[] {
  const trimmed = value.trim();
  if (isRequired && trimmed === '') return [{ field, problem: 'REQUIRED' }];
  if (trimmed.length > maxLength) return [{ field, problem: 'TOO_LONG' }];
  return [];
}

/**
 * Everything that prevents saving the offer. A draft needs only a title and a category;
 * the house limits apply once the offer is published.
 */
export function findOfferIssues(input: OfferInput, limits: OfferLimits, completeness: OfferCompleteness): OfferIssue[] {
  const isPublished = completeness === 'PUBLISHED';
  const issues: OfferIssue[] = [
    ...textIssue('title', input.title, MAX_OFFER_TITLE_LENGTH, true),
    ...textIssue('description', input.description, MAX_OFFER_DESCRIPTION_LENGTH, isPublished),
    ...textIssue('pickupLocation', input.pickupLocation, MAX_PICKUP_LOCATION_LENGTH, isPublished),
  ];
  if (input.categoryId === '') issues.push({ field: 'categoryId', problem: 'REQUIRED' });

  if (!isWholeNumberBetween(input.dailyFee, 0, MAX_DAILY_FEE)) issues.push({ field: 'dailyFee', problem: 'INVALID_NUMBER' });

  if (!isWholeNumberBetween(input.deposit, 0, Number.MAX_SAFE_INTEGER)) {
    issues.push({ field: 'deposit', problem: 'INVALID_NUMBER' });
  } else if (isPublished && input.deposit > limits.maxDeposit) {
    issues.push({ field: 'deposit', problem: 'ABOVE_HOUSE_LIMIT' });
  }

  if (!isWholeNumberBetween(input.maxLoanDays, 1, Number.MAX_SAFE_INTEGER)) {
    issues.push({ field: 'maxLoanDays', problem: 'INVALID_NUMBER' });
  } else if (isPublished && input.maxLoanDays > limits.maxLoanDays) {
    issues.push({ field: 'maxLoanDays', problem: 'ABOVE_HOUSE_LIMIT' });
  }
  return issues;
}

/** Parses a number typed into a form field; anything but a whole number becomes NaN (and an issue). */
export function parseWholeNumber(text: string): number {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}
