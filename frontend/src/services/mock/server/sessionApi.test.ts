import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { asUser, startServer, stopServer } from './serverTestHarness.ts';

describe('Session and demo accounts', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('offers one demo account per role', () => {
    const personas = asUser('jana', (server) => server.listDemoUsers()).map((user) => user.persona);
    expect(personas).toEqual(['NEW_NEIGHBOUR', 'BORROWER', 'OWNER', 'LOCAL_ADMIN', 'GLOBAL_ADMIN']);
  });

  it('returns the building of a resident and none for accounts without one', () => {
    expect(asUser('martin', (server) => server.getBuilding())?.id).toBe('korunni-48');
    expect(asUser('martin', (server) => server.getCurrentUser()).role).toBe('LOCAL_ADMIN');
    expect(asUser('klara', (server) => server.getBuilding())).toBeNull();
    expect(asUser('tomas', (server) => server.getBuilding())).toBeNull();
  });

  it('restores the seed data on reset', () => {
    asUser('petr', (server) => server.rejectLoanRequest('loan-106', { expectedVersion: 1 }));
    asUser('petr', (server) => {
      server.resetDemoData();
    });
    expect(asUser('petr', (server) => server.getNavigationCounts()).pendingLoanRequests).toBe(3);
  });
});
