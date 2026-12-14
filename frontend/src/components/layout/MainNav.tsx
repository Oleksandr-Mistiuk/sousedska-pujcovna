import { Fragment } from 'react';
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
        <Fragment key={entry.to}>
          {entry.section && (
            <p className="mt-4 mb-1 hidden px-3 text-xs font-bold tracking-wide text-muted uppercase md:block">
              {entry.section}
            </p>
          )}
          <NavLink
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
        </Fragment>
      ))}
    </nav>
  );
}
