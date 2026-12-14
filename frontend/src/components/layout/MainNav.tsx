import { NavLink } from 'react-router';
import { useSession } from '../../hooks/useSession.ts';
import { classNames } from '../../utils/classNames.ts';
import { Icon } from '../ui/Icon.tsx';
import { buildNavigation } from './navigationEntries.ts';

export function MainNav() {
  const { user, navigationCounts } = useSession();
  const entries = buildNavigation(user, navigationCounts);

  return (
    <nav aria-label="Hlavní navigace" className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
      {entries.map((entry) => (
        <NavLink
          key={entry.to}
          to={entry.to}
          className={({ isActive }) =>
            classNames(
              'flex min-h-11 flex-none items-center gap-2.5 rounded-[10px] px-3 py-2 font-medium md:w-full',
              isActive ? 'bg-primary-soft font-bold text-primary-ink' : 'hover:bg-surface',
            )
          }
        >
          <Icon name={entry.icon} />
          <span>{entry.label}</span>
          {entry.count !== undefined && entry.count > 0 && (
            <span className="ml-auto rounded-full bg-primary px-2 py-px text-xs font-bold text-white">
              {entry.count}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
