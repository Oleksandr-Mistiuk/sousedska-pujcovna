import { describe, expect, it } from 'vitest';
import { isValidTimeOfDay, isWithinQuietHours, suggestHandoverDate } from './handoverPolicy.ts';

describe('handover policy', () => {
  it('recognises the night quiet hours 22:00–7:00', () => {
    expect(['22:00', '23:30', '00:00', '06:59'].map(isWithinQuietHours)).toEqual([true, true, true, true]);
    expect(['07:00', '12:00', '21:59'].map(isWithinQuietHours)).toEqual([false, false, false]);
  });

  it('accepts only HH:MM times', () => {
    expect(isValidTimeOfDay('18:30')).toBe(true);
    expect(isValidTimeOfDay('8:30')).toBe(false);
    expect(isValidTimeOfDay('24:00')).toBe(false);
  });

  it('suggests the eve of an upcoming loan, tomorrow when it is too close, and the return day of a running one', () => {
    const today = '2026-12-14';
    expect(suggestHandoverDate({ status: 'APPROVED', from: '2026-12-20', to: '2026-12-22' }, today)).toBe('2026-12-19');
    expect(suggestHandoverDate({ status: 'APPROVED', from: '2026-12-15', to: '2026-12-16' }, today)).toBe('2026-12-15');
    expect(suggestHandoverDate({ status: 'ACTIVE', from: '2026-12-12', to: '2026-12-16' }, today)).toBe('2026-12-16');
  });
});
