import { describe, expect, it } from 'vitest';
import type { ItemAvailability } from '../types/availability.ts';
import { pickRangeDay } from './rangeSelection.ts';

const DAYS: ItemAvailability['days'] = {
  '2026-12-13': 'past',
  '2026-12-14': 'free',
  '2026-12-15': 'free',
  '2026-12-16': 'booked',
  '2026-12-17': 'free',
};

describe('pickRangeDay', () => {
  it('starts a range on a free day and completes it on a later one', () => {
    expect(pickRangeDay(null, '2026-12-14', DAYS)).toEqual({ kind: 'started', selection: { from: '2026-12-14', to: null } });
    expect(pickRangeDay({ from: '2026-12-14', to: null }, '2026-12-15', DAYS)).toEqual({
      kind: 'completed',
      range: { from: '2026-12-14', to: '2026-12-15' },
    });
  });

  it('allows a one-day range by clicking the same day twice', () => {
    expect(pickRangeDay({ from: '2026-12-14', to: null }, '2026-12-14', DAYS)).toMatchObject({ kind: 'completed' });
  });

  it('starts over after a complete range or when the end lies before the start', () => {
    expect(pickRangeDay({ from: '2026-12-14', to: '2026-12-15' }, '2026-12-17', DAYS)).toMatchObject({ kind: 'started' });
    expect(pickRangeDay({ from: '2026-12-15', to: null }, '2026-12-14', DAYS)).toEqual({
      kind: 'started',
      selection: { from: '2026-12-14', to: null },
    });
  });

  it('refuses occupied days and ranges across them', () => {
    expect(pickRangeDay(null, '2026-12-16', DAYS)).toEqual({ kind: 'unavailable', state: 'booked' });
    expect(pickRangeDay({ from: '2026-12-14', to: null }, '2026-12-17', DAYS)).toEqual({
      kind: 'interrupted',
      blockedDay: '2026-12-16',
      selection: { from: '2026-12-17', to: null },
    });
  });

  it('ignores past days and days outside the loaded window', () => {
    expect(pickRangeDay(null, '2026-12-13', DAYS)).toBeNull();
    expect(pickRangeDay(null, '2027-01-01', DAYS)).toBeNull();
  });
});
