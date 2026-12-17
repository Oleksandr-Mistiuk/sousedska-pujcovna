import { Avatar } from '../ui/Avatar.tsx';

/** Avatar and name of a neighbour in a table row. */
export function UserCell({ userId, fullName }: { userId: string; fullName: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <Avatar userId={userId} fullName={fullName} />
      <b>{fullName}</b>
    </span>
  );
}
