import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CatalogFilters } from '../../../types/item.ts';
import type { HouseRulesInput } from '../../../types/houseRules.ts';
import { asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';
import { state } from './serverState.ts';

const ALL: CatalogFilters = { query: '', categoryId: null, onlyAvailableNow: false, sort: 'newest' };

/* Seed rules of Korunní 48: max. 14 days and 5 000 Kč. Martin is the local administrator. */
const RULES: HouseRulesInput = {
  text: '1. Vracejte včas.\n2. Noční klid 22:00–7:00.',
  maxLoanDays: 14,
  maxDeposit: 5000,
  expectedVersion: 1,
};

/** Deletes a category as the given user (the endpoint answers with no body). */
function deleteCategoryAs(userId: string, categoryId: string): void {
  asUser(userId, (server) => {
    server.deleteCategory(categoryId);
  });
}

function catalogIdsOf(userId: string): string[] {
  return asUser(userId, (server) => server.listCatalog(ALL)).map((entry) => entry.item.id);
}

function latestAudit() {
  return state.db.auditLog[0];
}

describe('UC13 – categories', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('adds a category that owners can use immediately', () => {
    const category = asUser('martin', (server) => server.createCategory({ name: ' Elektronika ', recommendedMaxDeposit: 2500 }));
    expect(category).toMatchObject({ name: 'Elektronika', recommendedMaxDeposit: 2500 });
    expect(asUser('petr', (server) => server.listCategories()).map((entry) => entry.id)).toContain(category.id);
    expect(latestAudit()).toMatchObject({ action: 'CATEGORY_CREATED', actorId: 'martin', subjectLabel: 'Elektronika' });
  });

  it('counts the offers of every state in a category', () => {
    const tools = asUser('martin', (server) => server.listManagedCategories()).find((entry) => entry.category.id === 'tools');
    // Drill, ladder, saw (paused) and Petr's draft.
    expect(tools?.offerCount).toBe(4);
  });

  it('refuses a duplicate name regardless of case and diacritics, also from a second tab (concurrency)', () => {
    expect(errorCodeOf(() => asUser('martin', (server) => server.createCategory({ name: 'naradi', recommendedMaxDeposit: 0 })))).toBe(
      'CATEGORY_EXISTS',
    );
    asUser('martin', (server) => server.createCategory({ name: 'Hudební nástroje', recommendedMaxDeposit: 3000 }));
    expect(
      errorCodeOf(() => asUser('martin', (server) => server.createCategory({ name: 'HUDEBNI  NASTROJE', recommendedMaxDeposit: 3000 }))),
    ).toBe('CATEGORY_EXISTS');
  });

  it('validates the name and the recommended deposit', () => {
    expect(errorCodeOf(() => asUser('martin', (server) => server.createCategory({ name: ' ', recommendedMaxDeposit: 0 })))).toBe(
      'VALIDATION_FAILED',
    );
    expect(errorCodeOf(() => asUser('martin', (server) => server.createCategory({ name: 'Knihy', recommendedMaxDeposit: -1 })))).toBe(
      'VALIDATION_FAILED',
    );
  });

  it('deletes only an empty category', () => {
    expect(errorCodeOf(() => {
      deleteCategoryAs('martin', 'kids');
    })).toBe('CATEGORY_NOT_EMPTY');
    const books = asUser('martin', (server) => server.createCategory({ name: 'Knihy', recommendedMaxDeposit: 200 }));
    deleteCategoryAs('martin', books.id);
    expect(asUser('martin', (server) => server.listManagedCategories()).map((entry) => entry.category.id)).not.toContain(books.id);
    expect(latestAudit()).toMatchObject({ action: 'CATEGORY_DELETED', subjectLabel: 'Knihy' });
    expect(errorCodeOf(() => {
      deleteCategoryAs('martin', books.id);
    })).toBe('NOT_FOUND');
  });

  it('is reserved for the local administrator', () => {
    expect(errorCodeOf(() => asUser('petr', (server) => server.listManagedCategories()))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('petr', (server) => server.createCategory({ name: 'X', recommendedMaxDeposit: 0 })))).toBe(
      'FORBIDDEN',
    );
    expect(errorCodeOf(() => {
      deleteCategoryAs('klara', 'kids');
    })).toBe('FORBIDDEN');
  });
});

describe('UC13 – house rules', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('publishes the rules for every resident of the building', () => {
    const { rules, adjustedOffers } = asUser('martin', (server) => server.publishHouseRules(RULES));
    expect(rules).toMatchObject({ text: RULES.text, version: 2, publishedById: 'martin' });
    expect(adjustedOffers).toBe(0);
    expect(asUser('jana', (server) => server.getHouseRules()).text).toBe(RULES.text);
    expect(latestAudit()).toMatchObject({ action: 'HOUSE_RULES_PUBLISHED', actorId: 'martin' });
  });

  it('lowers published offers above the new limits but keeps the terms of existing loans', () => {
    const { adjustedOffers } = asUser('martin', (server) =>
      server.publishHouseRules({ ...RULES, maxLoanDays: 5, maxDeposit: 900 }),
    );
    // Tent (14 days, 1 000 Kč), stroller (14 days, 1 000 Kč), washer (1 500 Kč), sewing machine (7 days),
    // drill (7 days), projector (2 000 Kč), mower (1 000 Kč), saw (1 200 Kč); the ladder and the draft stay.
    expect(adjustedOffers).toBe(8);
    const tent = asUser('jana', (server) => server.getCatalogItem('tent-husky')).item;
    expect(tent).toMatchObject({ maxLoanDays: 5, deposit: 900, version: 2 });
    expect(asUser('petr', (server) => server.getMyOffer('grinder-draft')).item.version).toBe(1);

    const approved = asUser('jana', (server) => server.getMyLoans()).borrowed.find((entry) => entry.loan.id === 'loan-101');
    expect(approved?.loan.deposit).toBe(1000);
    expect(errorCodeOf(() => asUser('jana', (server) => server.acquireLock('tent-husky', { from: day(20), to: day(25) })))).toBe(
      'MAX_DURATION_EXCEEDED',
    );
  });

  it('refuses the owner’s edit that was based on the offer before the limits changed (concurrency)', () => {
    const tent = asUser('petr', (server) => server.getMyOffer('tent-husky')).item;
    asUser('martin', (server) => server.publishHouseRules({ ...RULES, maxLoanDays: 7 }));
    const edit = {
      title: tent.title,
      categoryId: tent.category.id,
      description: tent.description,
      pickupLocation: tent.pickupLocation,
      illustration: tent.illustration,
      imageUrl: tent.imageUrl,
      dailyFee: tent.dailyFee,
      deposit: tent.deposit,
      maxLoanDays: 14,
      expectedVersion: tent.version,
      publish: false,
    };
    expect(errorCodeOf(() => asUser('petr', (server) => server.updateOffer('tent-husky', edit)))).toBe('STALE_VERSION');
    expect(errorCodeOf(() => asUser('petr', (server) => server.updateOffer('tent-husky', { ...edit, expectedVersion: 2 })))).toBe(
      'HOUSE_RULES_EXCEEDED',
    );
  });

  it('refuses rules based on an outdated version (two administrators’ tabs)', () => {
    asUser('martin', (server) => server.publishHouseRules(RULES));
    expect(errorCodeOf(() => asUser('martin', (server) => server.publishHouseRules({ ...RULES, text: 'Jiná verze' })))).toBe(
      'STALE_VERSION',
    );
  });

  it('validates the text and the limits', () => {
    expect(errorCodeOf(() => asUser('martin', (server) => server.publishHouseRules({ ...RULES, text: '  ' })))).toBe(
      'VALIDATION_FAILED',
    );
    expect(errorCodeOf(() => asUser('martin', (server) => server.publishHouseRules({ ...RULES, maxLoanDays: 8 })))).toBe(
      'VALIDATION_FAILED',
    );
    expect(errorCodeOf(() => asUser('martin', (server) => server.publishHouseRules({ ...RULES, maxDeposit: 0.5 })))).toBe(
      'VALIDATION_FAILED',
    );
    expect(errorCodeOf(() => asUser('jana', (server) => server.publishHouseRules(RULES)))).toBe('FORBIDDEN');
  });
});

describe('UC13 – moderation of offers', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  const hide = { expectedVersion: 1, reason: 'Nabídka porušuje bod 5 pravidel domu.' };

  it('lists the published offers of the building, never the owners’ drafts', () => {
    const ids = asUser('martin', (server) => server.listModeratedOffers()).map((entry) => entry.item.id);
    expect(ids).toContain('saw-makita');
    expect(ids).not.toContain('grinder-draft');
    expect(errorCodeOf(() => asUser('martin', (server) => server.hideOffer('grinder-draft', hide)))).toBe('NOT_FOUND');
  });

  it('hides an offer from the catalog; the owner keeps it and sees the reason', () => {
    const item = asUser('martin', (server) => server.hideOffer('drill-bosch', hide));
    expect(item.moderation).toMatchObject({ hiddenById: 'martin', reason: hide.reason });
    expect(catalogIdsOf('jana')).not.toContain('drill-bosch');
    expect(errorCodeOf(() => asUser('jana', (server) => server.getCatalogItem('drill-bosch')))).toBe('NOT_FOUND');
    expect(asUser('petr', (server) => server.getMyOffer('drill-bosch')).item.moderation?.reason).toBe(hide.reason);
    expect(latestAudit()).toMatchObject({ action: 'OFFER_HIDDEN', subjectId: 'drill-bosch' });

    asUser('martin', (server) => server.restoreOffer('drill-bosch', { expectedVersion: 2 }));
    expect(catalogIdsOf('jana')).toContain('drill-bosch');
    expect(latestAudit()).toMatchObject({ action: 'OFFER_RESTORED' });
  });

  it('requires a reason and refuses hiding twice', () => {
    expect(errorCodeOf(() => asUser('martin', (server) => server.hideOffer('drill-bosch', { ...hide, reason: ' ' })))).toBe(
      'VALIDATION_FAILED',
    );
    asUser('martin', (server) => server.hideOffer('drill-bosch', hide));
    expect(errorCodeOf(() => asUser('martin', (server) => server.hideOffer('drill-bosch', { ...hide, expectedVersion: 2 })))).toBe(
      'INVALID_STATE',
    );
    expect(errorCodeOf(() => asUser('martin', (server) => server.restoreOffer('ladder-alu', { expectedVersion: 1 })))).toBe(
      'INVALID_STATE',
    );
  });

  it('decides on the version the administrator saw: a concurrent owner edit wins over a stale hide (two users)', () => {
    asUser('petr', (server) => server.pauseOffer('drill-bosch', { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('martin', (server) => server.hideOffer('drill-bosch', hide)))).toBe('STALE_VERSION');
  });

  it('refuses a request whose lock was taken before the offer was hidden (concurrency)', () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', { from: day(10), to: day(10) }));
    asUser('martin', (server) => server.hideOffer('drill-bosch', hide));
    expect(errorCodeOf(() => asUser('jana', (server) => server.createLoanRequest({ lockId: lock.id, note: '' })))).toBe(
      'ITEM_UNAVAILABLE',
    );
  });

  it('is reserved for the local administrator', () => {
    expect(errorCodeOf(() => asUser('petr', (server) => server.hideOffer('ladder-alu', hide)))).toBe('FORBIDDEN');
    expect(errorCodeOf(() => asUser('petr', (server) => server.listModeratedOffers()))).toBe('FORBIDDEN');
  });
});
