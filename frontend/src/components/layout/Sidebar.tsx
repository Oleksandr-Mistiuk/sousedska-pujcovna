import { useSession } from '../../hooks/useSession.ts';
import { formatDate, todayIso } from '../../utils/date.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Badge } from '../ui/Badge.tsx';
import { BuildingPlates } from './BuildingPlates.tsx';
import { MainNav } from './MainNav.tsx';

export function Sidebar() {
  const { user, building } = useSession();

  return (
    <aside className="flex flex-col border-b border-line bg-page p-3 md:sticky md:top-16.5 md:h-[calc(100vh-66px)] md:self-start md:overflow-auto md:border-r md:border-b-0 md:px-3.5 md:py-5">
      <div className="hidden md:block">
        <BuildingPlates building={building} />
        <p className="mx-1.5 mb-4 text-[13px] text-muted">{building.name}</p>
      </div>

      <div className="mb-2 flex items-center gap-2.5 rounded-xl border border-line p-2 md:mb-3.5 md:p-3">
        <Avatar userId={user.id} fullName={user.fullName} />
        <div>
          <b className="block leading-tight">{user.fullName}</b>
          <small className="text-[13px] text-muted">Byt {user.flatNumber}</small>
          <div className="mt-1">
            <Badge>Ověřený soused</Badge>
          </div>
        </div>
      </div>

      <MainNav />

      <p className="mt-auto hidden px-2 pt-3.5 text-xs text-muted md:block">
        Ukázková data · dnes je {formatDate(todayIso())}
      </p>
    </aside>
  );
}
