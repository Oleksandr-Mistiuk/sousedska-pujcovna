import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RegistrationInput } from '../../../types/community.ts';
import type { CatalogFilters } from '../../../types/item.ts';
import { asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';
import { state } from './serverState.ts';

/* Seed: Tomáš is a newcomer without a building; the invite code of Korunní 48 is KORUNNI-4821. */
const REGISTRATION: RegistrationInput = {
  firstName: 'Tomáš',
  lastName: 'Bílek',
  email: 'Tomas.Bilek@email.cz ',
  password: 'tajneheslo',
  hasConsented: true,
  buildingId: 'korunni-48',
  flatNumber: '5.03',
  inviteCode: '',
};

const ALL: CatalogFilters = { query: '', categoryId: null, onlyAvailableNow: false, sort: 'newest' };

function register(input: Partial<RegistrationInput> = {}) {
  return asUser('tomas', (server) => server.register({ ...REGISTRATION, ...input }));
}

describe('UC14 – registration of a new neighbour', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('offers the buildings with their flats', () => {
    const buildings = asUser('tomas', (server) => server.listRegistrationBuildings());
    expect(buildings.map((building) => building.id)).toEqual(['korunni-48', 'vinohradska-12', 'slezska-7']);
    expect(buildings[0]?.flatNumbers).toContain('3.12');
    expect(asUser('tomas', (server) => server.getMyRegistration()).request).toBeNull();
  });

  it('verifies the neighbour at once with the current invite code', () => {
    const registration = register({ inviteCode: ' korunni-4821' });
    expect(registration.request).toMatchObject({ status: 'APPROVED', method: 'INVITE_CODE', flatNumber: '5.03' });
    expect(asUser('tomas', (server) => server.getCurrentUser())).toMatchObject({
      status: 'VERIFIED_RESIDENT',
      fullName: 'Tomáš Bílek',
      email: 'tomas.bilek@email.cz',
      buildingId: 'korunni-48',
    });
    expect(asUser('tomas', (server) => server.listCatalog(ALL)).length).toBeGreaterThan(0);
    expect(state.db.auditLog[0]).toMatchObject({ action: 'MEMBER_VERIFIED_BY_CODE', subjectId: 'tomas' });
  });

  it('without a code, waits for the local administrator and keeps the catalog closed', () => {
    const registration = register();
    expect(registration).toMatchObject({ request: { status: 'PENDING', method: 'ADMIN_APPROVAL' }, buildingName: 'Bytový dům Korunní 48' });
    expect(errorCodeOf(() => asUser('tomas', (server) => server.listCatalog(ALL)))).toBe(
      'ACCOUNT_NOT_VERIFIED',
    );
    expect(asUser('martin', (server) => server.listMembershipRequests()).map((member) => member.fullName)).toContain('Tomáš Bílek');
    expect(errorCodeOf(() => register())).toBe('INVALID_STATE');
  });

  it('validates the form like the client does', () => {
    expect(errorCodeOf(() => register({ password: 'kratke' }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => register({ email: 'tomas@' }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => register({ hasConsented: false }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => register({ flatNumber: '9.99' }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => register({ buildingId: 'unknown' }))).toBe('VALIDATION_FAILED');
    expect(errorCodeOf(() => register({ inviteCode: 'KORUNNI-0000' }))).toBe('INVALID_INVITE_CODE');
    expect(asUser('tomas', (server) => server.getCurrentUser()).status).toBe('NEW');
  });

  it('refuses an e-mail of another account and a blocked e-mail', () => {
    expect(errorCodeOf(() => register({ email: 'JANA.NOVAKOVA@korunni48.cz' }))).toBe('EMAIL_TAKEN');
    expect(errorCodeOf(() => register({ email: 'nabidky@levne-zbozi.cz' }))).toBe('ACCOUNT_BLOCKED');
  });

  it('refuses an invite code the administrator replaced a moment ago (another tab)', () => {
    asUser('martin', (server) => server.regenerateInviteCode({ expectedVersion: 1 }));
    expect(errorCodeOf(() => register({ inviteCode: 'KORUNNI-4821' }))).toBe('INVALID_INVITE_CODE');
    const { code } = asUser('martin', (server) => server.getInviteCode());
    expect(register({ inviteCode: code }).request?.status).toBe('APPROVED');
  });

  it('lets a rejected neighbour ask again', () => {
    const pending = register();
    const requestId = pending.request?.id ?? '';
    asUser('martin', (server) => server.rejectMembership(requestId, { expectedVersion: 1, reason: 'Byt 5.03 je neobsazený.' }));
    expect(asUser('tomas', (server) => server.getMyRegistration()).request).toMatchObject({
      status: 'REJECTED',
      rejectionReason: 'Byt 5.03 je neobsazený.',
    });
    expect(register({ flatNumber: '5.04' }).request).toMatchObject({ status: 'PENDING', flatNumber: '5.04' });
  });

  it('keeps verified residents and the global administrator out of the registration', () => {
    expect(errorCodeOf(() => asUser('jana', (server) => server.register(REGISTRATION)))).toBe('INVALID_STATE');
    expect(errorCodeOf(() => asUser('klara', (server) => server.register(REGISTRATION)))).toBe('FORBIDDEN');
  });
});
