import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CatalogFilters, CreateOfferInput, OfferInput } from '../../../types/item.ts';
import { OWNER_BLOCK_MAX_DAYS } from '../../../utils/offerPolicy.ts';
import { LOCK_TTL_MINUTES } from '../../../utils/reservationPolicy.ts';
import { advanceMinutes, asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const ALL: CatalogFilters = { query: '', categoryId: null, onlyAvailableNow: false, sort: 'newest' };

/** Petr's offers of the seed: drill (active, pending requests from day 4), tent (approved loan day 6–9). */
const DRILL = 'drill-bosch';
const TENT = 'tent-husky';
const DRAFT = 'grinder-draft';

const VACUUM: OfferInput = {
  title: 'Vysavač Kärcher WD 3',
  categoryId: 'household',
  description: 'Mokré i suché vysávání, 17 l nádoba.',
  pickupLocation: 'Byt 2.04',
  illustration: 'box',
  imageUrl: null,
  dailyFee: 30,
  deposit: 800,
  maxLoanDays: 5,
};

function publish(input: Partial<CreateOfferInput> = {}): CreateOfferInput {
  return { ...VACUUM, publish: true, ...input };
}

/** Deletes a category as the given user (the endpoint answers with no body). */
function deleteCategoryAs(userId: string, categoryId: string): void {
  asUser(userId, (server) => {
    server.deleteCategory(categoryId);
  });
}

function catalogIdsOf(userId: string): string[] {
  return asUser(userId, (server) => server.listCatalog(ALL)).map((entry) => entry.item.id);
}

function dayStateFor(userId: string, itemId: string, offset: number) {
  return asUser(userId, (server) => server.getAvailability(itemId, { from: day(offset), to: day(offset) })).days[day(offset)];
}

describe('UC11 – adding an offer', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('publishes a complete offer straight into the catalog of the building', () => {
    const item = asUser('petr', (server) => server.createOffer(publish()));
    expect(item).toMatchObject({ status: 'ACTIVE', ownerId: 'petr', version: 1, category: { id: 'household', name: 'Domácnost' } });
    expect(catalogIdsOf('jana')).toContain(item.id);
    expect(asUser('jana', (server) => server.getCatalogItem(item.id)).isOwnedByCurrentUser).toBe(false);
  });

  it('keeps a draft private: it needs only a title and a category and nobody else can see it', () => {
    const draft = asUser('petr', (server) =>
      server.createOffer({ ...VACUUM, description: '', pickupLocation: '', publish: false }),
    );
    expect(draft.status).toBe('DRAFT');
    expect(catalogIdsOf('jana')).not.toContain(draft.id);
    expect(errorCodeOf(() => asUser('jana', (server) => server.getCatalogItem(draft.id)))).toBe('NOT_FOUND');
    expect(errorCodeOf(() => asUser('jana', (server) => server.acquireLock(draft.id, { from: day(2), to: day(2) })))).toBe(
      'NOT_FOUND',
    );
    expect(asUser('petr', (server) => server.listMyOffers()).map((offer) => offer.item.id)).toContain(draft.id);
  });

  it('refuses an incomplete offer, values above the house rules and a foreign building’s category', () => {
    expect(errorCodeOf(() => asUser('petr', (server) => server.createOffer(publish({ description: ' ' }))))).toBe(
      'VALIDATION_FAILED',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.createOffer(publish({ deposit: 1.5 }))))).toBe(
      'VALIDATION_FAILED',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.createOffer(publish({ deposit: 6000 }))))).toBe(
      'HOUSE_RULES_EXCEEDED',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.createOffer(publish({ maxLoanDays: 15 }))))).toBe(
      'HOUSE_RULES_EXCEEDED',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.createOffer(publish({ categoryId: 'nope' }))))).toBe(
      'CATEGORY_REMOVED',
    );
    // A draft may exceed the limits; they are checked when it is published.
    expect(asUser('petr', (server) => server.createOffer({ ...VACUUM, deposit: 6000, publish: false })).status).toBe('DRAFT');
  });

  it('refuses accounts that are not verified residents', () => {
    expect(errorCodeOf(() => asUser('tomas', (server) => server.createOffer(publish())))).toBe('ACCOUNT_NOT_VERIFIED');
    expect(errorCodeOf(() => asUser('klara', (server) => server.createOffer(publish())))).toBe('FORBIDDEN');
  });

  it('never leaves an offer without a category when the administrator deletes it at the same moment (concurrency)', () => {
    const category = asUser('martin', (server) => server.createCategory({ name: 'Elektronika', recommendedMaxDeposit: 2000 }));

    // The administrator is faster: the owner's form still offers the category, the server refuses it.
    deleteCategoryAs('martin', category.id);
    expect(errorCodeOf(() => asUser('petr', (server) => server.createOffer(publish({ categoryId: category.id }))))).toBe(
      'CATEGORY_REMOVED',
    );

    // The owner is faster: the category is no longer empty and cannot be deleted.
    const second = asUser('martin', (server) => server.createCategory({ name: 'Elektronika', recommendedMaxDeposit: 2000 }));
    asUser('petr', (server) => server.createOffer(publish({ categoryId: second.id })));
    expect(errorCodeOf(() => {
      deleteCategoryAs('martin', second.id);
    })).toBe('CATEGORY_NOT_EMPTY');
  });
});

describe('UC12 – managing own offers', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('lists the owner’s offers with their loans', () => {
    const offers = asUser('petr', (server) => server.listMyOffers());
    expect(offers.map((offer) => offer.item.id).sort()).toEqual([DRAFT, DRILL, 'saw-makita', TENT].sort());
    expect(offers.find((offer) => offer.item.id === DRILL)).toMatchObject({ completedLoans: 1, upcomingLoans: 2 });
  });

  it('applies changes to the catalog at once while requested loans keep their terms', () => {
    const item = asUser('petr', (server) =>
      server.updateOffer(DRILL, { ...VACUUM, title: 'Vrtačka Bosch', categoryId: 'tools', dailyFee: 80, expectedVersion: 1, publish: false }),
    );
    expect(item).toMatchObject({ title: 'Vrtačka Bosch', dailyFee: 80, status: 'ACTIVE', version: 2 });
    expect(asUser('jana', (server) => server.getCatalogItem(DRILL)).item.title).toBe('Vrtačka Bosch');

    const pending = asUser('petr', (server) => server.getLoanRequestsOverview()).pending;
    expect(pending.find((request) => request.loan.id === 'loan-106')?.loan.totalFee).toBe(100);
  });

  it('lets only the owner edit and refuses an edit based on an outdated version (two tabs)', () => {
    const edit = { ...VACUUM, categoryId: 'tools', expectedVersion: 1, publish: false };
    expect(errorCodeOf(() => asUser('jana', (server) => server.updateOffer(DRILL, edit)))).toBe('FORBIDDEN');

    asUser('petr', (server) => server.updateOffer(DRILL, edit));
    expect(errorCodeOf(() => asUser('petr', (server) => server.updateOffer(DRILL, { ...edit, title: 'Druhá karta' })))).toBe(
      'STALE_VERSION',
    );
    expect(asUser('jana', (server) => server.getCatalogItem(DRILL)).item.title).toBe(VACUUM.title);
  });

  it('publishes a draft together with the changes once it is complete', () => {
    const draft = asUser('petr', (server) => server.getMyOffer(DRAFT)).item;
    const incomplete = { ...VACUUM, title: draft.title, categoryId: 'tools', description: '', expectedVersion: 1, publish: true };
    expect(errorCodeOf(() => asUser('petr', (server) => server.updateOffer(DRAFT, incomplete)))).toBe('VALIDATION_FAILED');

    const published = asUser('petr', (server) => server.updateOffer(DRAFT, { ...incomplete, description: 'Kotouč 125 mm.' }));
    expect(published).toMatchObject({ status: 'ACTIVE', version: 2 });
    expect(catalogIdsOf('jana')).toContain(DRAFT);
  });

  it('pauses an offer: it leaves the catalog, refuses new reservations and can be activated again', () => {
    const paused = asUser('petr', (server) => server.pauseOffer(DRILL, { expectedVersion: 1 }));
    expect(paused).toMatchObject({ status: 'PAUSED', version: 2 });
    expect(catalogIdsOf('jana')).not.toContain(DRILL);
    expect(errorCodeOf(() => asUser('jana', (server) => server.acquireLock(DRILL, { from: day(10), to: day(10) })))).toBe(
      'ITEM_UNAVAILABLE',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.pauseOffer(DRILL, { expectedVersion: 2 })))).toBe(
      'INVALID_STATE',
    );

    asUser('petr', (server) => server.activateOffer(DRILL, { expectedVersion: 2 }));
    expect(catalogIdsOf('jana')).toContain(DRILL);
  });

  it('refuses a request whose lock was taken before the owner paused the offer (concurrency)', () => {
    const lock = asUser('jana', (server) => server.acquireLock(DRILL, { from: day(10), to: day(11) }));
    asUser('petr', (server) => server.pauseOffer(DRILL, { expectedVersion: 1 }));
    expect(errorCodeOf(() => asUser('jana', (server) => server.createLoanRequest({ lockId: lock.id, note: '' })))).toBe(
      'ITEM_UNAVAILABLE',
    );
    expect(asUser('petr', (server) => server.getLoanRequestsOverview()).pending.map((request) => request.loan.from)).not.toContain(
      day(10),
    );
  });
});

describe('UC12 – blocking days for personal use', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('blocks free days for neighbours and frees them again when removed', () => {
    const item = asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(20), to: day(22) }));
    const block = item.ownerBlocks.find((candidate) => candidate.from === day(20));
    expect(block).toMatchObject({ to: day(22) });
    expect(dayStateFor('jana', DRILL, 21)).toBe('ownerBlocked');
    expect(errorCodeOf(() => asUser('jana', (server) => server.acquireLock(DRILL, { from: day(21), to: day(21) })))).toBe(
      'DATES_UNAVAILABLE',
    );

    asUser('petr', (server) => server.removeOwnerBlock(DRILL, block?.id ?? ''));
    expect(dayStateFor('jana', DRILL, 21)).toBe('free');
    // Removing it again (e.g. from a second tab) is not an error.
    expect(errorCodeOf(() => asUser('petr', (server) => server.removeOwnerBlock(DRILL, block?.id ?? '')))).toBeNull();
  });

  it('refuses days of an approved loan or a pending request, past days and too long ranges', () => {
    expect(errorCodeOf(() => asUser('petr', (server) => server.addOwnerBlock(TENT, { from: day(8), to: day(10) })))).toBe(
      'DATES_UNAVAILABLE',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(4), to: day(4) })))).toBe(
      'DATES_UNAVAILABLE',
    );
    expect(errorCodeOf(() => asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(-1), to: day(1) })))).toBe(
      'VALIDATION_FAILED',
    );
    expect(
      errorCodeOf(() => asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(1), to: day(OWNER_BLOCK_MAX_DAYS + 1) }))),
    ).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => asUser('jana', (server) => server.addOwnerBlock(DRILL, { from: day(30), to: day(30) })))).toBe(
      'FORBIDDEN',
    );
  });

  it('respects a neighbour’s TTL lock on the same days until it expires (concurrency)', () => {
    asUser('jana', (server) => server.acquireLock(DRILL, { from: day(20), to: day(21) }));
    expect(errorCodeOf(() => asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(21), to: day(23) })))).toBe(
      'DATES_TEMPORARILY_LOCKED',
    );

    advanceMinutes(LOCK_TTL_MINUTES + 1);
    asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(21), to: day(23) }));
    expect(errorCodeOf(() => asUser('jana', (server) => server.acquireLock(DRILL, { from: day(20), to: day(21) })))).toBe(
      'DATES_UNAVAILABLE',
    );
  });

  it('refuses a block over days a neighbour requested while the owner’s calendar was open (concurrency)', () => {
    const lock = asUser('jana', (server) => server.acquireLock(DRILL, { from: day(25), to: day(26) }));
    asUser('jana', (server) => server.createLoanRequest({ lockId: lock.id, note: '' }));
    // The owner's calendar is outdated: the days are already requested, so the block is refused.
    expect(errorCodeOf(() => asUser('petr', (server) => server.addOwnerBlock(DRILL, { from: day(26), to: day(27) })))).toBe(
      'DATES_UNAVAILABLE',
    );
  });
});
