import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LOCK_TTL_MINUTES, LOCK_TTL_MS } from '../../../utils/reservationPolicy.ts';
import { advanceMinutes, asUser, day, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const RANGE = { from: day(10), to: day(11) };

describe('UC2 – availability calendar', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('shows each day from the point of view of the current user', () => {
    const tent = asUser('jana', (server) => server.getAvailability('tent-husky', { from: day(-1), to: day(14) })).days;
    expect(tent[day(-1)]).toBe('past');
    expect(tent[day(6)]).toBe('reservedByMe');
    expect(tent[day(13)]).toBe('booked');
    expect(tent[day(14)]).toBe('ownerBlocked');
    expect(tent[day(10)]).toBe('free');
  });

  it('shows a foreign lock as temporarily locked, but not to its holder', () => {
    const range = { from: day(4), to: day(4) };
    expect(asUser('jana', (server) => server.getAvailability('sewing-singer', range)).days[day(4)]).toBe('temporarilyLocked');
    expect(asUser('hana', (server) => server.getAvailability('sewing-singer', range)).days[day(4)]).toBe('free');
  });
});

describe('UC2 – TTL locks', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it(`holds the range for ${String(LOCK_TTL_MINUTES)} minutes`, () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    expect(Date.parse(lock.expiresAt) - Date.now()).toBe(LOCK_TTL_MS);
  });

  it('refuses a competing lock on an overlapping range until the first one expires', () => {
    asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    const overlapping = { from: day(11), to: day(12) };

    expect(errorCodeOf(() => asUser('hana', (server) => server.acquireLock('drill-bosch', overlapping)))).toBe(
      'DATES_TEMPORARILY_LOCKED',
    );

    advanceMinutes(LOCK_TTL_MINUTES - 1);
    expect(errorCodeOf(() => asUser('hana', (server) => server.acquireLock('drill-bosch', overlapping)))).toBe(
      'DATES_TEMPORARILY_LOCKED',
    );

    advanceMinutes(2);
    expect(asUser('hana', (server) => server.acquireLock('drill-bosch', overlapping)).userId).toBe('hana');
  });

  it('frees the range immediately on release, and release is idempotent', () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    asUser('jana', (server) => {
      server.releaseLock(lock.id);
    });
    asUser('jana', (server) => {
      server.releaseLock(lock.id);
    });
    expect(asUser('hana', (server) => server.acquireLock('drill-bosch', RANGE)).userId).toBe('hana');
  });

  it('replaces the previous lock of the same user on the same item', () => {
    asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    asUser('jana', (server) => server.acquireLock('drill-bosch', { from: day(20), to: day(20) }));
    expect(asUser('hana', (server) => server.acquireLock('drill-bosch', RANGE)).userId).toBe('hana');
  });

  it('releases all locks of a user on sign-out', () => {
    asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    asUser('jana', (server) => {
      server.signOut();
    });
    expect(asUser('hana', (server) => server.acquireLock('drill-bosch', RANGE)).userId).toBe('hana');
  });

  it('validates the item and the range', () => {
    const lockAs = (userId: string, itemId: string, range: { from: string; to: string }) =>
      errorCodeOf(() => asUser(userId, (server) => server.acquireLock(itemId, range)));

    expect(lockAs('petr', 'drill-bosch', RANGE)).toBe('FORBIDDEN');
    expect(lockAs('jana', 'saw-makita', RANGE)).toBe('ITEM_UNAVAILABLE');
    expect(lockAs('jana', 'drill-bosch', { from: day(10), to: day(17) })).toBe('MAX_DURATION_EXCEEDED');
    expect(lockAs('jana', 'drill-bosch', { from: day(11), to: day(10) })).toBe('DATES_UNAVAILABLE');
    expect(lockAs('jana', 'tent-husky', { from: day(13), to: day(14) })).toBe('DATES_UNAVAILABLE');
    expect(lockAs('tomas', 'drill-bosch', RANGE)).toBe('ACCOUNT_NOT_VERIFIED');
  });
});

describe('UC2 – loan request from a lock', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('turns the lock into a pending request and opens its conversation', () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    const loan = asUser('jana', (server) => server.createLoanRequest({ lockId: lock.id, note: '  Poličky  ' }));

    expect(loan).toMatchObject({ status: 'PENDING', borrowerId: 'jana', totalFee: 100, version: 1, note: 'Poličky' });
    const conversation = asUser('jana', (server) => server.getConversation(loan.id));
    expect(conversation.messages.map((message) => message.kind)).toEqual(['SYSTEM', 'TEXT']);
    expect(asUser('jana', (server) => server.getAvailability('drill-bosch', RANGE)).days[day(10)]).toBe('reservedByMe');
  });

  it('refuses an expired lock', () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    advanceMinutes(LOCK_TTL_MINUTES + 1);
    expect(errorCodeOf(() => asUser('jana', (server) => server.createLoanRequest({ lockId: lock.id, note: '' })))).toBe(
      'LOCK_EXPIRED',
    );
  });

  it('refuses the lock of another user', () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    expect(errorCodeOf(() => asUser('hana', (server) => server.createLoanRequest({ lockId: lock.id, note: '' })))).toBe(
      'FORBIDDEN',
    );
  });

  it('can expire a lock on demand (demo helper)', () => {
    const lock = asUser('jana', (server) => server.acquireLock('drill-bosch', RANGE));
    asUser('jana', (server) => server.expireLock(lock.id));
    advanceMinutes(0.01);
    expect(errorCodeOf(() => asUser('jana', (server) => server.expireLock(lock.id)))).toBe('LOCK_EXPIRED');
  });
});
