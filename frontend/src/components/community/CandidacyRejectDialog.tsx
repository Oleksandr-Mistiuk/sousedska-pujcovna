import type { CandidacyEntry } from '../../types/community.ts';
import type { ActionResult } from '../../types/feedback.ts';
import { MAX_REJECTION_REASON_LENGTH } from '../../utils/registrationPolicy.ts';
import { ReasonDialog } from '../ui/ReasonDialog.tsx';

interface CandidacyRejectDialogProps {
  entry: CandidacyEntry;
  isProcessing: boolean;
  onConfirm: (reason: string) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC15 – a rejected candidate sees the reason in the profile. */
export function CandidacyRejectDialog({ entry, isProcessing, onConfirm, onClose }: CandidacyRejectDialogProps) {
  return (
    <ReasonDialog
      title="Zamítnout kandidaturu"
      description={`${entry.candidate.fullName} · ${entry.buildingName}, byt ${entry.candidate.flatNumber}`}
      label="Důvod zamítnutí *"
      placeholder="Např. dům má zatím dost správců"
      hint="Kandidát uvidí důvod ve svém profilu a může kandidovat znovu."
      missingReasonMessage="Uveďte prosím důvod zamítnutí."
      confirmLabel="Zamítnout kandidaturu"
      maxLength={MAX_REJECTION_REASON_LENGTH}
      isProcessing={isProcessing}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
