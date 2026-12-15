import { useState } from 'react';
import { CandidacyList } from '../components/community/CandidacyList.tsx';
import { CandidacyRejectDialog } from '../components/community/CandidacyRejectDialog.tsx';
import { BuildingOverviewTable } from '../components/platform/BuildingOverviewTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Card } from '../components/ui/Card.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { StatTile } from '../components/ui/StatTile.tsx';
import { usePlatformOverview } from '../hooks/usePlatform.ts';
import type { CandidacyEntry } from '../types/community.ts';
import { CANDIDACY_REVIEW_DAYS } from '../utils/adminPolicy.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** Landing page of the global administrator: buildings, key figures and candidacies to decide (UC15, UC17). */
export function PlatformOverviewPage() {
  const { overview, candidacyDecisions } = usePlatformOverview();
  const [rejecting, setRejecting] = useState<CandidacyEntry | null>(null);
  const data = overview.data;

  return (
    <>
      <PageHeader title="Přehled platformy" description="Technický chod, eskalace a dohled nad domy" />
      {overview.error !== undefined && <Alert tone="danger">{getErrorMessage(overview.error)}</Alert>}
      {!data && overview.error === undefined && <LoadingIndicator label="Načítání přehledu…" />}
      {data && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Domy na platformě" value={String(data.buildings.length)} />
            <StatTile label="Ověření sousedé" value={String(data.verifiedResidents)} />
            <StatTile label="Probíhající výpůjčky" value={String(data.activeLoans)} />
            <StatTile label="Eskalované spory" value={String(data.escalatedDisputes)} isAlert={data.escalatedDisputes > 0} />
          </div>
          <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0">
              <h2 className="mb-2.5 text-lg font-bold">Domy</h2>
              <BuildingOverviewTable buildings={data.buildings} />
            </div>
            <div className="min-w-0">
              <Card title="Kandidatury ke globálnímu schválení" className="mb-3.5">
                <p className="mb-3 text-muted">
                  Dům bez lokálního správce, nebo správce nerozhodl do {CANDIDACY_REVIEW_DAYS} dnů.
                </p>
                {data.candidacies.length === 0 ? (
                  <p className="text-muted">Nic ke schválení.</p>
                ) : (
                  <CandidacyList
                    entries={data.candidacies}
                    pendingCandidacyId={candidacyDecisions.pendingCandidacyId}
                    showBuilding
                    isApprovalDisabled={false}
                    onApprove={(entry) => void candidacyDecisions.approve(entry)}
                    onReject={setRejecting}
                  />
                )}
              </Card>
              <Card title="Soukromí">
                <p className="text-muted">
                  Globální administrátor vidí auditní log rozhodnutí a podklady eskalovaných sporů. K ostatním
                  soukromým konverzacím přístup nemá.
                </p>
              </Card>
            </div>
          </div>
        </>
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
    </>
  );
}
