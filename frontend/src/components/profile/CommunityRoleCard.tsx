import type { MyProfile } from '../../types/community.ts';
import { CANDIDACY_REVIEW_DAYS, MAX_LOCAL_ADMINS } from '../../utils/adminPolicy.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { CandidacyCriteriaList } from './CandidacyCriteriaList.tsx';

interface CommunityRoleCardProps {
  profile: MyProfile;
  isProcessing: boolean;
  onApply: () => void;
  onRespond: (accept: boolean) => void;
}

/** UC15 – the resident's way to the role of a local administrator, in the state it is in. */
export function CommunityRoleCard({ profile, isProcessing, onApply, onRespond }: CommunityRoleCardProps) {
  const { user, candidacy, criteria, adminCount, nominatedByName } = profile;
  const isPending = candidacy?.status === 'PENDING';
  const canApply = criteria.every((criterion) => criterion.isMet);

  let content;
  if (user.role === 'LOCAL_ADMIN') {
    content = (
      <Alert tone="success">
        Jste lokálním správcem domu ({adminCount} z {MAX_LOCAL_ADMINS} správců). Správa domu je v levém menu.
      </Alert>
    );
  } else if (isPending && candidacy.origin === 'NOMINATION') {
    content = (
      <>
        <Alert tone="info" className="mb-3">
          Správce {nominatedByName ?? ''} vás jmenoval svým zástupcem. Přijetím získáte práva lokálního správce.
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={isProcessing}
            onClick={() => {
              onRespond(true);
            }}
          >
            Přijmout roli správce
          </Button>
          <Button
            variant="secondary"
            disabled={isProcessing}
            onClick={() => {
              onRespond(false);
            }}
          >
            Odmítnout
          </Button>
        </div>
      </>
    );
  } else if (isPending) {
    content = (
      <Alert tone="warning">
        Kandidatura odeslána {formatDate(dateOfTimestamp(candidacy.createdAt))} a čeká na schválení stávajícím správcem.
        Bez reakce do {CANDIDACY_REVIEW_DAYS} dnů ji posoudí globální administrátor.
      </Alert>
    );
  } else {
    content = (
      <>
        {candidacy?.status === 'REJECTED' && candidacy.origin === 'APPLICATION' && (
          <Alert tone="danger" className="mb-3">
            Poslední kandidatura byla zamítnuta: „{candidacy.rejectionReason}“
          </Alert>
        )}
        <CandidacyCriteriaList criteria={criteria} />
        {!canApply && (
          <Alert tone="warning" className="mb-3">
            Kandidaturu zatím nelze podat – nejsou splněny všechny podmínky výše.
          </Alert>
        )}
        <Button disabled={!canApply || isProcessing} onClick={onApply}>
          Kandidovat na správce domu
        </Button>
      </>
    );
  }

  return (
    <Card title="Správa komunity" className="mb-3.5">
      <p className="mb-3 text-muted">
        Lokální správce schvaluje nové sousedy a nestranně rozhoduje spory v domě. Dům může mít 1–{MAX_LOCAL_ADMINS}{' '}
        správce.
      </p>
      {content}
    </Card>
  );
}
