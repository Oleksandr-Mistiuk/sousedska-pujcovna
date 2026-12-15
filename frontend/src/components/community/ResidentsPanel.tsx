import { useState } from 'react';
import { useBuildingCommunity } from '../../hooks/useCommunity.ts';
import type { CandidacyEntry } from '../../types/community.ts';
import type { UserSummary } from '../../types/user.ts';
import { MAX_LOCAL_ADMINS } from '../../utils/adminPolicy.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { Card } from '../ui/Card.tsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { CandidacyList } from './CandidacyList.tsx';
import { CandidacyRejectDialog } from './CandidacyRejectDialog.tsx';
import { ResidentTable } from './ResidentTable.tsx';

/** "Obyvatelé a správci" tab – residents, administrators and candidacies of the building (UC15, UC16). */
export function ResidentsPanel() {
  const { community, pendingResidentId, candidacyDecisions, nominate, deactivate } = useBuildingCommunity();
  const [deactivating, setDeactivating] = useState<UserSummary | null>(null);
  const [rejecting, setRejecting] = useState<CandidacyEntry | null>(null);
  const data = community.data;

  if (community.error !== undefined && !data) return <Alert tone="danger">{getErrorMessage(community.error)}</Alert>;
  if (!data) return <LoadingIndicator label="Načítání obyvatel…" />;
  const isFull = data.adminCount >= MAX_LOCAL_ADMINS;

  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <ResidentTable
          residents={data.residents}
          pendingResidentId={pendingResidentId}
          isAdminCapacityFull={isFull}
          onNominate={(resident) => void nominate(resident)}
          onDeactivate={setDeactivating}
        />
        <p className="mt-2 text-[13px] text-muted">Deaktivace je určena pro odstěhované obyvatele.</p>
      </div>
      <div className="min-w-0">
        <Card title="Kandidatury" className="mb-3.5">
          <p className="mb-3 text-muted">
            Správců je {data.adminCount} z {MAX_LOCAL_ADMINS}.
            {isFull && ' Další kandidaturu lze schválit, až se uvolní místo.'}
          </p>
          {data.candidacies.length === 0 ? (
            <p className="text-muted">Žádné čekající kandidatury.</p>
          ) : (
            <CandidacyList
              entries={data.candidacies}
              pendingCandidacyId={candidacyDecisions.pendingCandidacyId}
              showBuilding={false}
              isApprovalDisabled={isFull}
              onApprove={(entry) => void candidacyDecisions.approve(entry)}
              onReject={setRejecting}
            />
          )}
        </Card>
        <Card title="Princip nejnižších oprávnění">
          <p className="text-muted">
            Lokální správce působí jen ve svém domě a nemá přístup k soukromým chatům obyvatel. Ke sporu vidí pouze
            komunikaci připojenou jako důkaz.
          </p>
        </Card>
      </div>
      {deactivating && (
        <ConfirmDialog
          title="Deaktivovat účet"
          description={`${deactivating.fullName} · byt ${deactivating.flatNumber}`}
          confirmLabel="Deaktivovat"
          isProcessing={pendingResidentId === deactivating.id}
          onConfirm={() => deactivate(deactivating)}
          onClose={() => {
            setDeactivating(null);
          }}
        >
          <p>
            Soused ztratí přístup ke katalogu a jeho zveřejněné nabídky se pozastaví. Hodnocení a historie výpůjček
            zůstanou zachovány.
          </p>
        </ConfirmDialog>
      )}
      {rejecting && (
        <CandidacyRejectDialog
          entry={rejecting}
          isProcessing={candidacyDecisions.pendingCandidacyId === rejecting.candidacy.id}
          onConfirm={(reason) => candidacyDecisions.reject(rejecting, reason)}
          onClose={() => {
            setRejecting(null);
          }}
        />
      )}
    </div>
  );
}
