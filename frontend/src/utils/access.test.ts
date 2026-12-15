import { describe, expect, it } from 'vitest';
import { homePathFor, resolveAccess } from './access.ts';

describe('route access', () => {
  it('grants resident screens only to verified residents', () => {
    expect(resolveAccess({ role: 'RESIDENT', status: 'VERIFIED_RESIDENT' }, 'resident')).toBe('granted');
    expect(resolveAccess({ role: 'LOCAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'resident')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'NEW' }, 'resident')).toBe('redirectHome');
    expect(resolveAccess({ role: 'RESIDENT', status: 'PENDING_APPROVAL' }, 'resident')).toBe('redirectHome');
    expect(resolveAccess({ role: 'RESIDENT', status: 'DEACTIVATED' }, 'resident')).toBe('redirectHome');
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'resident')).toBe('redirectHome');
  });

  it('keeps the registration for accounts without a verified membership', () => {
    expect(resolveAccess({ role: 'RESIDENT', status: 'NEW' }, 'newcomer')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'REJECTED' }, 'newcomer')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'DEACTIVATED' }, 'newcomer')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'VERIFIED_RESIDENT' }, 'newcomer')).toBe('redirectHome');
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'newcomer')).toBe('redirectHome');
  });

  it('grants the platform screens only to the global administrator', () => {
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'globalAdmin')).toBe('granted');
    expect(resolveAccess({ role: 'LOCAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'globalAdmin')).toBe('redirectHome');
  });

  it('grants the building administration only to its local administrator', () => {
    expect(resolveAccess({ role: 'LOCAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'localAdmin')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'VERIFIED_RESIDENT' }, 'localAdmin')).toBe('redirectHome');
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'localAdmin')).toBe('redirectHome');
    expect(resolveAccess({ role: 'RESIDENT', status: 'NEW' }, 'localAdmin')).toBe('redirectHome');
  });

  it('sends each account to its own home page', () => {
    expect(homePathFor({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' })).toBe('/admin/overview');
    expect(homePathFor({ role: 'RESIDENT', status: 'VERIFIED_RESIDENT' })).toBe('/catalog');
    expect(homePathFor({ role: 'RESIDENT', status: 'PENDING_APPROVAL' })).toBe('/registration');
  });
});
