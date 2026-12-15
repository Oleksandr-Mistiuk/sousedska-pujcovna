import { describe, expect, it } from 'vitest';
import type { OfferInput } from '../types/item.ts';
import { findOfferIssues, MAX_OFFER_TITLE_LENGTH, parseWholeNumber } from './offerPolicy.ts';

const LIMITS = { maxLoanDays: 14, maxDeposit: 5000 };

const COMPLETE: OfferInput = {
  title: 'Vrtačka',
  categoryId: 'tools',
  description: 'Funkční, s kufrem.',
  pickupLocation: 'Byt 2.04',
  illustration: 'drill',
  imageUrl: null,
  dailyFee: 50,
  deposit: 500,
  maxLoanDays: 7,
};

describe('findOfferIssues', () => {
  it('accepts a complete offer within the house limits', () => {
    expect(findOfferIssues(COMPLETE, LIMITS, 'PUBLISHED')).toEqual([]);
  });

  it('requires only a title and a category for a draft', () => {
    const draft = { ...COMPLETE, description: '', pickupLocation: ' ', deposit: 9000, maxLoanDays: 30 };
    expect(findOfferIssues(draft, LIMITS, 'DRAFT')).toEqual([]);
    expect(findOfferIssues({ ...draft, title: ' ', categoryId: '' }, LIMITS, 'DRAFT')).toEqual([
      { field: 'title', problem: 'REQUIRED' },
      { field: 'categoryId', problem: 'REQUIRED' },
    ]);
  });

  it('requires the description and the pickup place for publishing', () => {
    expect(findOfferIssues({ ...COMPLETE, description: '', pickupLocation: '' }, LIMITS, 'PUBLISHED')).toEqual([
      { field: 'description', problem: 'REQUIRED' },
      { field: 'pickupLocation', problem: 'REQUIRED' },
    ]);
  });

  it('checks the house limits only for a published offer', () => {
    const above = { ...COMPLETE, deposit: 5001, maxLoanDays: 15 };
    expect(findOfferIssues(above, LIMITS, 'PUBLISHED')).toEqual([
      { field: 'deposit', problem: 'ABOVE_HOUSE_LIMIT' },
      { field: 'maxLoanDays', problem: 'ABOVE_HOUSE_LIMIT' },
    ]);
    expect(findOfferIssues({ ...COMPLETE, deposit: 5000, maxLoanDays: 14 }, LIMITS, 'PUBLISHED')).toEqual([]);
  });

  it('refuses numbers that are not whole and texts that are too long', () => {
    const invalid = { ...COMPLETE, title: 'x'.repeat(MAX_OFFER_TITLE_LENGTH + 1), dailyFee: -1, deposit: Number.NaN, maxLoanDays: 0 };
    expect(findOfferIssues(invalid, LIMITS, 'DRAFT')).toEqual([
      { field: 'title', problem: 'TOO_LONG' },
      { field: 'dailyFee', problem: 'INVALID_NUMBER' },
      { field: 'deposit', problem: 'INVALID_NUMBER' },
      { field: 'maxLoanDays', problem: 'INVALID_NUMBER' },
    ]);
  });
});

describe('parseWholeNumber', () => {
  it('parses digits and turns anything else into NaN', () => {
    expect(parseWholeNumber(' 500 ')).toBe(500);
    expect(parseWholeNumber('')).toBeNaN();
    expect(parseWholeNumber('1.5')).toBeNaN();
    expect(parseWholeNumber('-3')).toBeNaN();
  });
});
