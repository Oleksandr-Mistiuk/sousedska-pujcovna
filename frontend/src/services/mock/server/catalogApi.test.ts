import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CatalogFilters } from '../../../types/item.ts';
import { asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const ALL: CatalogFilters = { query: '', categoryId: null, onlyAvailableNow: false, sort: 'newest' };

describe('UC1 – catalog', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists only active items of the resident’s building', () => {
    const items = asUser('jana', (server) => server.listCatalog(ALL));
    expect(items.map((entry) => entry.item.id)).not.toContain('saw-makita');
    expect(items).toHaveLength(8);
    expect(items.every((entry) => entry.item.status === 'ACTIVE')).toBe(true);
  });

  it('searches without diacritics and case', () => {
    const items = asUser('jana', (server) => server.listCatalog({ ...ALL, query: 'VRTACKA' }));
    expect(items.map((entry) => entry.item.id)).toEqual(['drill-bosch']);
  });

  it('filters by category', () => {
    const items = asUser('jana', (server) => server.listCatalog({ ...ALL, categoryId: 'household' }));
    expect(items.map((entry) => entry.item.id).sort()).toEqual(['sewing-singer', 'washer-karcher']);
  });

  it('marks a lent item with its return date and can hide it', () => {
    const washer = asUser('jana', (server) => server.getCatalogItem('washer-karcher'));
    expect(washer.borrowedUntil).toBe(day(1));

    const available = asUser('jana', (server) => server.listCatalog({ ...ALL, onlyAvailableNow: true }));
    expect(available.map((entry) => entry.item.id)).not.toContain('washer-karcher');
  });

  it('sorts by price, cheapest first', () => {
    const items = asUser('jana', (server) => server.listCatalog({ ...ALL, sort: 'cheapest' }));
    const fees = items.map((entry) => entry.item.dailyFee);
    expect(fees).toEqual([...fees].sort((a, b) => a - b));
  });

  it('flags the items of the current user', () => {
    const drill = asUser('petr', (server) => server.getCatalogItem('drill-bosch'));
    expect(drill.isOwnedByCurrentUser).toBe(true);
    expect(asUser('jana', (server) => server.getCatalogItem('drill-bosch')).isOwnedByCurrentUser).toBe(false);
  });

  it('refuses accounts that are not verified residents', () => {
    expect(errorCodeOf(() => asUser('tomas', (server) => server.listCatalog(ALL)))).toBe('ACCOUNT_NOT_VERIFIED');
    expect(errorCodeOf(() => asUser('klara', (server) => server.listCatalog(ALL)))).toBe('FORBIDDEN');
  });

  it('answers 404 for an unknown item', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.getCatalogItem('nope')))).toBe('NOT_FOUND');
  });
});
