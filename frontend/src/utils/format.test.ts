import { describe, expect, it } from 'vitest';
import { formatDayCount, formatLoanCount, formatOfferCount, formatRating } from './format.ts';

describe('Czech formatting', () => {
  it('declines counts by the Czech plural rules', () => {
    expect([1, 2, 4, 5, 0].map(formatLoanCount)).toEqual(['1 výpůjčka', '2 výpůjčky', '4 výpůjčky', '5 výpůjček', '0 výpůjček']);
    expect(formatOfferCount(3)).toBe('3 nabídky');
    expect(formatDayCount(1)).toBe('1\u00a0den'); // a non-breaking space keeps the number with its unit
  });

  it('writes ratings with a decimal comma', () => {
    expect(formatRating(4.5)).toBe('4,5');
    expect(formatRating(5)).toBe('5,0');
  });
});
