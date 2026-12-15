import type { User } from '../types/user.ts';

/** Who a group of routes is meant for; a newcomer is an account without a verified membership (UC14). */
export type Audience = 'newcomer' | 'resident' | 'localAdmin' | 'globalAdmin';

/**
 * Outcome of the client-side route guard. The server enforces the same rules;
 * the guard only keeps the UI from showing screens the user cannot use.
 */
export type AccessDecision = 'granted' | 'redirectHome';

export function isVerifiedResident(user: Pick<User, 'role' | 'status'>): boolean {
  return user.role !== 'GLOBAL_ADMIN' && user.status === 'VERIFIED_RESIDENT';
}

function isAllowed(user: Pick<User, 'role' | 'status'>, audience: Audience): boolean {
  switch (audience) {
    case 'globalAdmin':
      return user.role === 'GLOBAL_ADMIN';
    case 'newcomer':
      return user.role !== 'GLOBAL_ADMIN' && user.status !== 'VERIFIED_RESIDENT';
    case 'resident':
      return isVerifiedResident(user);
    case 'localAdmin':
      return isVerifiedResident(user) && user.role === 'LOCAL_ADMIN';
  }
}

export function resolveAccess(user: Pick<User, 'role' | 'status'>, audience: Audience): AccessDecision {
  return isAllowed(user, audience) ? 'granted' : 'redirectHome';
}

/** Landing page of a user right after signing in; a newcomer continues the registration. */
export function homePathFor(user: Pick<User, 'role' | 'status'>): string {
  if (user.role === 'GLOBAL_ADMIN') return '/admin/overview';
  return isVerifiedResident(user) ? '/catalog' : '/registration';
}
