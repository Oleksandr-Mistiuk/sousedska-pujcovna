import type { CandidacyEntry } from '../../types/community.ts';
import { GLOBAL_REVIEW_REASON_TEXTS } from '../../utils/communityMessages.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { formatLoanCount, formatRating } from '../../utils/format.ts';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';

interface CandidacyListProps {
  entries: CandidacyEntry[];
  pendingCandidacyId: string | null;
  /** The global administrator decides candidacies of several buildings. */
  showBuilding: boolean;
  /** A full building cannot get another administrator (the server checks it again). */
  isApprovalDisabled: boolean;
  onApprove: (entry: CandidacyEntry) => void;
  onReject: (entry: CandidacyEntry) => void;
}

/** UC15 – applications for the administrator role waiting for a decision. */
export function CandidacyList(props: CandidacyListProps) {
  const { entries, pendingCandidacyId, showBuilding, isApprovalDisabled, onApprove, onReject } = props;
  return (
    <ul className="flex flex-col gap-3">
      {entries.map((entry) => {
        const { candidacy, candidate, buildingName, globalReason } = entry;
        const isPending = pendingCandidacyId === candidacy.id;
        return (
          <li key={candidacy.id} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
              <b>{candidate.fullName}</b>
              {globalReason && <Badge tone="warning">{GLOBAL_REVIEW_REASON_TEXTS[globalReason]}</Badge>}
            </div>
            <p className="text-[14px] text-muted">
              {showBuilding ? `${buildingName}, byt ${candidate.flatNumber}` : `Byt ${candidate.flatNumber}`} · ★{' '}
              {candidate.rating === null ? '–' : formatRating(candidate.rating)} · {formatLoanCount(candidate.completedLoans)} ·
              podáno {formatDate(dateOfTimestamp(candidacy.createdAt))}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Button
                variant="success"
                size="sm"
                disabled={isPending || isApprovalDisabled}
                onClick={() => {
                  onApprove(entry);
                }}
              >
                Schválit
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={isPending}
                onClick={() => {
                  onReject(entry);
                }}
              >
                Zamítnout
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
