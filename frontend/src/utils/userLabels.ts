import type { DemoPersona, DemoUser, User, UserStatus } from '../types/user.ts';

/** Czech labels of accounts, roles and the demo personas. */

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  NEW: 'Neregistrovaný',
  PENDING_APPROVAL: 'Čeká na ověření',
  VERIFIED_RESIDENT: 'Ověřený soused',
  REJECTED: 'Bez přístupu',
  DEACTIVATED: 'Deaktivovaný účet',
};

export const DEMO_PERSONA_LABELS: Record<DemoPersona, string> = {
  NEW_NEIGHBOUR: 'Nový soused',
  BORROWER: 'Vypůjčitel',
  OWNER: 'Vlastník',
  LOCAL_ADMIN: 'Lokální správce',
  GLOBAL_ADMIN: 'Globální admin',
};

/** Second line of a demo account button, e.g. "Jana · byt 3.12" or "Registrace". */
export function describeDemoUser(demoUser: DemoUser): string {
  if (demoUser.persona === 'GLOBAL_ADMIN') return 'Platform Ops';
  const firstName = demoUser.fullName.split(' ')[0] ?? demoUser.fullName;
  switch (demoUser.status) {
    case 'NEW':
      return 'Registrace';
    case 'PENDING_APPROVAL':
      return 'Čeká na schválení';
    case 'REJECTED':
      return 'Přístup zamítnut';
    case 'DEACTIVATED':
      return 'Účet deaktivován';
    case 'VERIFIED_RESIDENT':
      return `${firstName} · byt ${demoUser.flatNumber}`;
  }
}

export interface AccountBadge {
  label: string;
  /** Role badges (administrators) are highlighted, the verification status is not. */
  isRole: boolean;
}

/** Badges under the name in the sidebar. */
export function accountBadges(user: Pick<User, 'role' | 'status'>): AccountBadge[] {
  if (user.role === 'GLOBAL_ADMIN') return [{ label: 'Globální administrátor', isRole: true }];
  const badges: AccountBadge[] = [{ label: USER_STATUS_LABELS[user.status], isRole: false }];
  if (user.role === 'LOCAL_ADMIN') badges.push({ label: 'Lokální správce', isRole: true });
  return badges;
}

/** Display name; a newcomer without registration is just a visitor. */
export function displayName(user: Pick<User, 'fullName' | 'status'>): string {
  return user.status === 'NEW' ? 'Návštěvník' : user.fullName;
}
