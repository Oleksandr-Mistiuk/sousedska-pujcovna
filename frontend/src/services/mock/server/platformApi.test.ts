import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RegistrationInput } from '../../../types/community.ts';
import { asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

const REGISTRATION: RegistrationInput = {
  firstName: 'Tomáš',
  lastName: 'Bílek',
  email: 'tomas@spam.cz',
  password: 'tajneheslo',
  hasConsented: true,
  buildingId: 'korunni-48',
  flatNumber: '5.03',
  inviteCode: '',
};

describe('Global administrator – overview and audit log', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('summarises the buildings of the platform', () => {
    const overview = asUser('klara', (server) => server.getPlatformOverview());
    expect(overview.buildings.map((entry) => [entry.building.name, entry.adminNames, entry.pendingMembers])).toEqual([
      ['Bytový dům Korunní 48', ['Martin Král'], 2],
      ['Bytový dům Vinohradská 12', ['Lucie Veselá'], 0],
      ['Bytový dům Slezská 7', [], 0],
    ]);
    expect(overview.buildings[0]).toMatchObject({ openDisputes: 1 });
    expect(overview).toMatchObject({ escalatedDisputes: 0 });
    expect(overview.verifiedResidents).toBe(13);
    expect(errorCodeOf(() => asUser('martin', (server) => server.getPlatformOverview()))).toBe('FORBIDDEN');
  });

  it('lists the audit log newest first with names, filtered by building', () => {
    asUser('martin', (server) => server.approveMembership('membership-seed-1', { expectedVersion: 1 }));
    const [latest] = asUser('klara', (server) => server.listAuditLog(null));
    expect(latest).toMatchObject({
      entry: { action: 'MEMBERSHIP_APPROVED', subjectLabel: 'Lenka Benešová' },
      actorName: 'Martin Král',
      buildingName: 'Bytový dům Korunní 48',
    });
    const slezska = asUser('klara', (server) => server.listAuditLog('slezska-7'));
    expect(slezska.map((row) => row.entry.action)).toEqual(['CANDIDACY_SUBMITTED']);
    expect(errorCodeOf(() => asUser('martin', (server) => server.listAuditLog(null)))).toBe('FORBIDDEN');
  });
});

describe('Global administrator – code lists', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('keeps category templates unique and offers them to local administrators', () => {
    asUser('klara', (server) => server.createGlobalCategory({ name: 'Hudební nástroje', recommendedMaxDeposit: 4000 }));
    expect(asUser('martin', (server) => server.listGlobalCategories()).map((category) => category.name)).toContain('Hudební nástroje');
    expect(
      errorCodeOf(() => asUser('klara', (server) => server.createGlobalCategory({ name: ' naradi', recommendedMaxDeposit: 100 }))),
    ).toBe('CATEGORY_EXISTS');
    expect(errorCodeOf(() => asUser('jana', (server) => server.listGlobalCategories()))).toBe('FORBIDDEN');
  });

  it('deletes a template without touching the categories of the buildings', () => {
    const deleteTools = () => {
      asUser('klara', (server) => {
        server.deleteGlobalCategory('global-tools');
      });
    };
    deleteTools();
    expect(asUser('jana', (server) => server.listCategories()).map((category) => category.name)).toContain('Nářadí');
    expect(errorCodeOf(deleteTools)).toBe('NOT_FOUND');
  });
});

describe('Global administrator – account blocks', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  const block = (value: string, kind: 'EMAIL' | 'IP_RANGE' = 'EMAIL') =>
    asUser('klara', (server) => server.createAccountBlock({ kind, value, reason: 'Spam' }));

  it('blocks an e-mail – the registration is refused at once', () => {
    block(' Tomas@Spam.cz');
    expect(errorCodeOf(() => asUser('tomas', (server) => server.register(REGISTRATION)))).toBe('ACCOUNT_BLOCKED');
    expect(errorCodeOf(() => block('tomas@spam.cz'))).toBe('BLOCK_EXISTS');
  });

  it('validates the value and requires a reason', () => {
    expect(errorCodeOf(() => block('tomas@'))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => block('10.0.0.0/33', 'IP_RANGE'))).toBe('VALIDATION_FAILED');
    expect(block('10.0.0.0/24', 'IP_RANGE').value).toBe('10.0.0.0/24');
    expect(
      errorCodeOf(() => asUser('klara', (server) => server.createAccountBlock({ kind: 'EMAIL', value: 'a@b.cz', reason: ' ' }))),
    ).toBe('VALIDATION_FAILED');
  });

  it('unblocks idempotently (two administrators at once) and lets the neighbour register again', () => {
    const created = block('tomas@spam.cz');
    const unblock = () => {
      asUser('klara', (server) => {
        server.deleteAccountBlock(created.id);
      });
    };
    unblock();
    unblock();
    expect(asUser('klara', (server) => server.listAccountBlocks()).some((entry) => entry.id === created.id)).toBe(false);
    expect(asUser('tomas', (server) => server.register(REGISTRATION)).request?.status).toBe('PENDING');
  });
});
