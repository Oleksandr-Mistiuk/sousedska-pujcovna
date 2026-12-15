import type { NavigationCounts } from '../../types/navigation.ts';
import type { User } from '../../types/user.ts';
import { isVerifiedResident } from '../../utils/access.ts';
import type { IconName } from '../ui/Icon.tsx';

export interface NavEntry {
  to: string;
  label: string;
  icon: IconName;
  count?: number;
  /** Heading of the group the entry starts (shown on wide screens). */
  section?: string;
}

/** Main navigation for the signed-in account. Lives outside MainNav.tsx because of Fast Refresh. */
export function buildNavigation(user: Pick<User, 'role' | 'status'>, counts: NavigationCounts): NavEntry[] {
  if (user.role === 'GLOBAL_ADMIN') {
    return [
      { to: '/admin/overview', label: 'Přehled', icon: 'grid', count: counts.candidaciesToReview },
      { to: '/admin/escalations', label: 'Eskalované spory', icon: 'scale', count: counts.escalatedDisputes },
      { to: '/admin/audit', label: 'Auditní log', icon: 'list' },
      { to: '/admin/code-lists', label: 'Číselníky', icon: 'tag' },
      { to: '/admin/blocks', label: 'Blokace účtů', icon: 'ban' },
    ];
  }
  if (!isVerifiedResident(user)) return [{ to: '/registration', label: 'Registrace', icon: 'user' }];

  const entries: NavEntry[] = [
    { to: '/catalog', label: 'Katalog', icon: 'search' },
    { to: '/loans', label: 'Moje půjčky', icon: 'swap', count: counts.loansNeedingAction },
    { to: '/requests', label: 'Žádosti ke schválení', icon: 'inbox', count: counts.pendingLoanRequests },
    { to: '/messages', label: 'Zprávy', icon: 'chat' },
    { to: '/offers', label: 'Moje nabídky', icon: 'box' },
    { to: '/profile', label: 'Můj profil', icon: 'user', count: counts.pendingNominations },
  ];
  if (user.role === 'LOCAL_ADMIN') {
    entries.push(
      {
        to: '/building/disputes',
        label: 'Spory a incidenty',
        icon: 'scale',
        count: counts.disputesToDecide,
        section: 'Správa domu',
      },
      { to: '/building/community', label: 'Sousedé a správci', icon: 'users', count: counts.communityRequests },
      { to: '/building/catalog', label: 'Kategorie a pravidla', icon: 'tag' },
    );
  }
  return entries;
}
