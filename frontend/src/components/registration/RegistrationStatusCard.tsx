import type { MyRegistration } from '../../types/community.ts';
import type { UserStatus } from '../../types/user.ts';
import { formatTimestamp } from '../../utils/date.ts';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { Timeline } from '../ui/Timeline.tsx';

interface RegistrationStatusCardProps {
  status: Extract<UserStatus, 'PENDING_APPROVAL' | 'REJECTED' | 'DEACTIVATED'>;
  registration: MyRegistration;
  onApplyAgain: () => void;
}

const TITLE_CLASS = 'mt-2 mb-1.5 text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight';

/** UC14 – where the neighbour's request is: waiting for the administrator, rejected, or a closed account. */
export function RegistrationStatusCard({ status, registration, onApplyAgain }: RegistrationStatusCardProps) {
  const { request, buildingName, email } = registration;

  if (status === 'PENDING_APPROVAL') {
    return (
      <Card className="max-w-160">
        <Badge tone="warning">Čeká na schválení</Badge>
        <h1 className={TITLE_CLASS}>Čeká na schválení správcem</h1>
        <p className="mb-4 text-muted">
          Žádost o vstup do komunity domu {buildingName ?? ''}
          {request && `, byt ${request.flatNumber},`} byla odeslána lokálnímu správci.
        </p>
        <Timeline
          items={[
            { key: 'registered', title: 'Registrace dokončena', description: email },
            {
              key: 'sent',
              title: 'Žádost odeslána správci',
              description: request ? formatTimestamp(request.createdAt) : '',
            },
            {
              key: 'review',
              title: 'Ověření lokálním správcem',
              description: 'Správce porovná jméno a číslo bytu s domovním seznamem.',
            },
            { key: 'access', title: 'Přístup ke katalogu a rezervacím', description: 'Hned po schválení.' },
          ]}
        />
        <p className="mt-4 text-[13px] text-muted">Stránka se sama aktualizuje, jakmile správce rozhodne.</p>
      </Card>
    );
  }

  const isRejected = status === 'REJECTED';
  return (
    <Card className="max-w-160">
      <Badge tone="danger">{isRejected ? 'Přístup zamítnut' : 'Účet deaktivován'}</Badge>
      <h1 className={TITLE_CLASS}>{isRejected ? 'Přístup zamítnut' : 'Účet byl deaktivován'}</h1>
      <p className="mb-4 text-muted">
        {isRejected
          ? `Důvod od správce: „${request?.rejectionReason ?? ''}“`
          : `Správce domu ${buildingName ?? ''} účet deaktivoval, protože jste se odstěhovali. Pokud bydlíte jinde, podejte novou žádost.`}
      </p>
      <Button onClick={onApplyAgain}>Podat novou žádost</Button>
    </Card>
  );
}
