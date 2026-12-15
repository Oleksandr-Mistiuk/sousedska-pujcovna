import { useState } from 'react';
import { useInviteCode, usePendingMembers } from '../../hooks/useCommunity.ts';
import type { PendingMember } from '../../types/community.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { MAX_REJECTION_REASON_LENGTH } from '../../utils/registrationPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Card } from '../ui/Card.tsx';
import { EmptyState } from '../ui/EmptyState.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { ReasonDialog } from '../ui/ReasonDialog.tsx';
import { InviteCodeCard } from './InviteCodeCard.tsx';
import { PendingMembersTable } from './PendingMembersTable.tsx';

/** "Čekající sousedé" tab of UC16. */
export function MembershipPanel() {
  const { members, pendingRequestId, approve, reject } = usePendingMembers();
  const { code, isRegenerating, regenerate } = useInviteCode();
  const [rejecting, setRejecting] = useState<PendingMember | null>(null);

  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        {members.error !== undefined && <Alert tone="danger">{getErrorMessage(members.error)}</Alert>}
        {!members.data && members.error === undefined && <LoadingIndicator label="Načítání žádostí…" />}
        {members.data &&
          (members.data.length === 0 ? (
            <EmptyState title="Fronta je prázdná" description="Všechny žádosti o vstup jsou vyřízené." />
          ) : (
            <PendingMembersTable
              members={members.data}
              pendingRequestId={pendingRequestId}
              onApprove={(member) => void approve(member)}
              onReject={setRejecting}
            />
          ))}
      </div>
      <div className="min-w-0">
        {code.error !== undefined && <Alert tone="danger">{getErrorMessage(code.error)}</Alert>}
        <InviteCodeCard code={code.data} isRegenerating={isRegenerating} onRegenerate={(current) => void regenerate(current)} />
        <Card title="Jak ověřovat">
          <p className="text-muted">
            Porovnejte jméno a číslo bytu s domovním seznamem nájemníků nebo s osobní znalostí. Zamítnutí vyžaduje
            uvedení důvodu – soused ho uvidí a může požádat znovu.
          </p>
        </Card>
      </div>
      {rejecting && (
        <ReasonDialog
          title="Zamítnout žádost o vstup"
          description={`${rejecting.fullName} · byt ${rejecting.request.flatNumber}`}
          label="Důvod zamítnutí *"
          placeholder="Např. v bytě podle domovního seznamu bydlí jiná rodina"
          hint="Soused uvidí důvod při dalším přihlášení."
          missingReasonMessage="Uveďte prosím důvod – soused podle něj žádost opraví."
          confirmLabel="Zamítnout žádost"
          maxLength={MAX_REJECTION_REASON_LENGTH}
          isProcessing={pendingRequestId === rejecting.request.id}
          onConfirm={(reason) => reject(rejecting, reason)}
          onClose={() => {
            setRejecting(null);
          }}
        />
      )}
    </div>
  );
}
