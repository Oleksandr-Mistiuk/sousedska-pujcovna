import type { PendingMember } from '../../types/community.ts';
import { formatTimestamp } from '../../utils/date.ts';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { DataTable } from '../ui/DataTable.tsx';
import { UserCell } from './UserCell.tsx';

interface PendingMembersTableProps {
  members: PendingMember[];
  pendingRequestId: string | null;
  onApprove: (member: PendingMember) => void;
  onReject: (member: PendingMember) => void;
}

/** UC16 – neighbours asking to join the building. */
export function PendingMembersTable({ members, pendingRequestId, onApprove, onReject }: PendingMembersTableProps) {
  return (
    <DataTable
      columns={['Soused', 'Kontakt', 'Byt', 'Žádost', 'Akce']}
      rows={members.map((member) => ({
        key: member.request.id,
        cells: [
          <UserCell key="user" userId={member.request.userId} fullName={member.fullName} />,
          <span key="email" className="break-all">
            {member.email}
          </span>,
          <span key="flat" className="flex flex-wrap items-center gap-1.5">
            {member.request.flatNumber}
            {member.isFlatOccupied && <Badge tone="warning">Byt má registrovaného člena</Badge>}
          </span>,
          formatTimestamp(member.request.createdAt),
          <span key="actions" className="flex flex-wrap gap-1.5">
            <Button
              variant="success"
              size="sm"
              disabled={pendingRequestId === member.request.id}
              onClick={() => {
                onApprove(member);
              }}
            >
              Schválit přístup
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={pendingRequestId === member.request.id}
              onClick={() => {
                onReject(member);
              }}
            >
              Zamítnout
            </Button>
          </span>,
        ],
      }))}
    />
  );
}
