import type { UserSummary } from '../../types/user.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Card } from '../ui/Card.tsx';

export function OwnerCard({ owner }: { owner: UserSummary }) {
  return (
    <Card className="flex items-center gap-3">
      <Avatar userId={owner.id} fullName={owner.fullName} />
      <div>
        <strong className="block">{owner.fullName}</strong>
        <span className="block text-sm text-muted">
          Byt {owner.flatNumber} · ★ {owner.rating ?? '–'} · {owner.onTimeReturnRate ?? '–'} % vráceno včas
        </span>
      </div>
    </Card>
  );
}
