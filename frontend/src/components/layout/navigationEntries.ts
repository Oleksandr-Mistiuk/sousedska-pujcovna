import type { NavigationCounts } from '../../types/navigation.ts';
import type { User } from '../../types/user.ts';
import { isVerifiedResident } from '../../utils/access.ts';
import type { IconName } from '../ui/Icon.tsx';

export interface NavEntry {
  to: string;
  label: string;
  icon: IconName;
  count?: number;
}

/**
 * Main navigation for the signed-in account. Lives outside MainNav.tsx because of Fast Refresh.
 * Entries are added stage by stage as the screens of the remaining use cases are implemented.
 */
export function buildNavigation(user: Pick<User, 'role' | 'status'>, counts: NavigationCounts): NavEntry[] {
  if (user.role === 'GLOBAL_ADMIN') {
    return [{ to: '/admin/escalations', label: 'Eskalované spory', icon: 'scale' }];
  }
  if (!isVerifiedResident(user)) return [{ to: '/catalog', label: 'Katalog', icon: 'search' }];

  return [
    { to: '/catalog', label: 'Katalog', icon: 'search' },
    { to: '/loans', label: 'Moje půjčky', icon: 'swap', count: counts.awaitingHandover },
    { to: '/requests', label: 'Žádosti ke schválení', icon: 'inbox', count: counts.pendingLoanRequests },
    { to: '/messages', label: 'Zprávy', icon: 'chat' },
  ];
}
