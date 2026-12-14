import type { User } from '../types/user.ts';

/** Who a group of routes is meant for. */
export type Audience = 'resident' | 'localAdmin' | 'globalAdmin';

/**
 * Outcome of the client-side route guard. The server enforces the same rules;
 * the guard only keeps the UI from showing screens the user cannot use.
 */
export type AccessDecision = 'granted' | 'verificationRequired' | 'redirectHome';

export function isVerifiedResident(user: Pick<User, 'role' | 'status'>): boolean {
  return user.role !== 'GLOBAL_ADMIN' && user.status === 'VERIFIED_RESIDENT';
}

export function resolveAccess(user: Pick<User, 'role' | 'status'>, audience: Audience): AccessDecision {
  if (audience === 'globalAdmin') return user.role === 'GLOBAL_ADMIN' ? 'granted' : 'redirectHome';
  if (user.role === 'GLOBAL_ADMIN') return 'redirectHome';
  if (user.status !== 'VERIFIED_RESIDENT') return 'verificationRequired';
  if (audience === 'localAdmin' && user.role !== 'LOCAL_ADMIN') return 'redirectHome';
  return 'granted';
}

/** Landing page of a user right after signing in. */
export function homePathFor(user: Pick<User, 'role'>): string {
  return user.role === 'GLOBAL_ADMIN' ? '/admin/escalations' : '/catalog';
}
