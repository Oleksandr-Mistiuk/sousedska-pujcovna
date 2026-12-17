import type { User } from '../../types/user.ts';
import { formatRating } from '../../utils/format.ts';
import { accountBadges } from '../../utils/userLabels.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Badge } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';
import { StatTile } from '../ui/StatTile.tsx';

/** The public part of the account that neighbours see next to a request or an offer. */
export function ProfileSummary({ user, buildingName }: { user: User; buildingName: string }) {
  return (
    <>
      <Card className="mb-3.5 flex items-center gap-3.5">
        <Avatar userId={user.id} fullName={user.fullName} />
        <div className="min-w-0">
          <h2 className="text-xl/tight font-bold">{user.fullName}</h2>
          <p className="text-muted">
            Byt {user.flatNumber} · {buildingName}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {accountBadges(user).map((badge) => (
              <Badge key={badge.label} tone={badge.isRole ? 'info' : 'success'}>
                {badge.label}
              </Badge>
            ))}
          </div>
        </div>
      </Card>
      <div className="mb-3.5 grid gap-3 sm:grid-cols-3">
        <StatTile label="Průměrné hodnocení" value={user.rating === null ? '–' : formatRating(user.rating)} />
        <StatTile label="Dokončené výpůjčky" value={String(user.completedLoans)} />
        <StatTile label="Včasné vracení" value={user.onTimeReturnRate === null ? '–' : `${String(user.onTimeReturnRate)} %`} />
      </div>
    </>
  );
}
