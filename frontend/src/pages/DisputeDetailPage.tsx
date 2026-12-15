import { useParams } from 'react-router';
import { DisputeCaseFile } from '../components/disputes/DisputeCaseFile.tsx';
import { DisputeStatusBadge } from '../components/disputes/DisputeStatusBadge.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { BackLink } from '../components/ui/BackLink.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useDisputeDetail } from '../hooks/useDisputes.ts';
import { useSession } from '../hooks/useSession.ts';
import { disputeReference, PROBLEM_KIND_LABELS } from '../utils/disputeMessages.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** UC10/UC17 – case file of one dispute: local arbitration, or the final decision of the global administrator. */
export function DisputeDetailPage() {
  const { disputeId = '' } = useParams();
  const { user } = useSession();
  const { detail, error, isDeciding, decide } = useDisputeDetail(disputeId);
  const isGlobalAdmin = user.role === 'GLOBAL_ADMIN';

  return (
    <>
      {isGlobalAdmin ? (
        <BackLink to="/admin/escalations" label="Eskalované spory" />
      ) : (
        <BackLink to="/building/disputes" label="Spory a incidenty" />
      )}
      {error !== undefined && !detail && <Alert tone="danger">{getErrorMessage(error)}</Alert>}
      {!detail && error === undefined && <LoadingIndicator label="Načítání spisu…" />}
      {detail && (
        <>
          <PageHeader
            title={detail.item.title}
            description={`${disputeReference(detail.dispute.id)} · ${PROBLEM_KIND_LABELS[detail.dispute.kind]}`}
            actions={<DisputeStatusBadge status={detail.dispute.status} />}
          />
          <DisputeCaseFile
            detail={detail}
            viewerId={user.id}
            isGlobalAdmin={isGlobalAdmin}
            isDeciding={isDeciding}
            onDecide={decide}
          />
        </>
      )}
    </>
  );
}
