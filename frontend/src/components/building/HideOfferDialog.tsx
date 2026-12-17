import type { ActionResult } from '../../types/feedback.ts';
import type { ModeratedOffer } from '../../types/item.ts';
import { MAX_MODERATION_REASON_LENGTH } from '../../utils/houseRulesPolicy.ts';
import { ReasonDialog } from '../ui/ReasonDialog.tsx';

interface HideOfferDialogProps {
  offer: ModeratedOffer;
  isProcessing: boolean;
  onConfirm: (reason: string) => Promise<ActionResult>;
  onClose: () => void;
}

/** UC13 – hiding an inappropriate offer needs a reason the owner will see. */
export function HideOfferDialog({ offer, isProcessing, onConfirm, onClose }: HideOfferDialogProps) {
  return (
    <ReasonDialog
      title="Skrýt nabídku z katalogu"
      description={`${offer.item.title} · ${offer.owner.fullName}, byt ${offer.owner.flatNumber}`}
      label="Důvod skrytí *"
      placeholder="Např. nabídka porušuje bod 5 pravidel domu"
      hint="Vlastník uvidí důvod v Mých nabídkách. Rozpracované výpůjčky pokračují."
      missingReasonMessage="Uveďte prosím důvod – vlastník podle něj nabídku upraví."
      confirmLabel="Skrýt z katalogu"
      maxLength={MAX_MODERATION_REASON_LENGTH}
      isProcessing={isProcessing}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
