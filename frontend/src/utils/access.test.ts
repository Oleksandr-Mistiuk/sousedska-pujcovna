import { describe, expect, it } from 'vitest';
import { homePathFor, resolveAccess } from './access.ts';

describe('route access', () => {
  it('grants resident screens only to verified residents', () => {
    expect(resolveAccess({ role: 'RESIDENT', status: 'VERIFIED_RESIDENT' }, 'resident')).toBe('granted');
    expect(resolveAccess({ role: 'LOCAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'resident')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'NEW' }, 'resident')).toBe('verificationRequired');
    expect(resolveAccess({ role: 'RESIDENT', status: 'PENDING_APPROVAL' }, 'resident')).toBe('verificationRequired');
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'resident')).toBe('redirectHome');
  });

  it('grants the platform screens only to the global administrator', () => {
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'globalAdmin')).toBe('granted');
    expect(resolveAccess({ role: 'LOCAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'globalAdmin')).toBe('redirectHome');
  });

  it('grants the building administration only to its local administrator', () => {
    expect(resolveAccess({ role: 'LOCAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'localAdmin')).toBe('granted');
    expect(resolveAccess({ role: 'RESIDENT', status: 'VERIFIED_RESIDENT' }, 'localAdmin')).toBe('redirectHome');
    expect(resolveAccess({ role: 'GLOBAL_ADMIN', status: 'VERIFIED_RESIDENT' }, 'localAdmin')).toBe('redirectHome');
    expect(resolveAccess({ role: 'RESIDENT', status: 'NEW' }, 'localAdmin')).toBe('verificationRequired');
  });

  it('sends each role to its own home page', () => {
    expect(homePathFor({ role: 'GLOBAL_ADMIN' })).toBe('/admin/escalations');
    expect(homePathFor({ role: 'RESIDENT' })).toBe('/catalog');
  });
});
