import { describe, expect, it } from 'vitest';
import { addHours, arePhotosRequired, isValidAward, isValidClaim, suggestedClaim } from './disputePolicy.ts';
import { addToAverage, isValidStarCount, ratingDeadline } from './ratingPolicy.ts';

describe('dispute rules', () => {
  it('suggests half of the deposit rounded to the claim step', () => {
    expect(suggestedClaim(1500)).toBe(750);
    expect(suggestedClaim(300)).toBe(150);
    expect(suggestedClaim(1000)).toBe(500);
  });

  it('accepts a claim from 1 CZK up to the deposit, an award from nothing up to the deposit', () => {
    expect(isValidClaim(0, 500)).toBe(false);
    expect(isValidClaim(500, 500)).toBe(true);
    expect(isValidClaim(501, 500)).toBe(false);
    expect(isValidClaim(10.5, 500)).toBe(false);
    expect(isValidAward(0, 500)).toBe(true);
    expect(isValidAward(-1, 500)).toBe(false);
  });

  it('needs photos for damage, not for a late return', () => {
    expect(arePhotosRequired('DAMAGE')).toBe(true);
    expect(arePhotosRequired('MISSING_PART')).toBe(true);
    expect(arePhotosRequired('LATE_RETURN')).toBe(false);
  });

  it('adds hours to a time stamp across midnight', () => {
    expect(addHours('2026-12-14T23:00:00.000Z', 48)).toBe('2026-12-16T23:00:00.000Z');
  });
});

describe('rating rules', () => {
  it('closes the rating window 14 days after the return', () => {
    expect(ratingDeadline('2026-12-07')).toBe('2026-12-21');
  });

  it('accepts whole stars from 1 to 5', () => {
    expect([0, 1, 5, 6, 4.5].map(isValidStarCount)).toEqual([false, true, true, false, false]);
  });

  it('adds a review to the average with one decimal', () => {
    expect(addToAverage(4.8, 2, 5)).toBe(4.9);
    expect(addToAverage(null, 0, 4)).toBe(4);
    expect(addToAverage(4.6, 4, 5)).toBe(4.7);
  });
});
