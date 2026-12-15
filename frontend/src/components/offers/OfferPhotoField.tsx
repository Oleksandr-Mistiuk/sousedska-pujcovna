import { useImageAttachment } from '../../hooks/useImageAttachment.ts';
import type { CategoryTone, ItemIllustration } from '../../types/item.ts';
import { ILLUSTRATION_LABELS } from '../../utils/offerMessages.ts';
import { ITEM_ILLUSTRATIONS } from '../../utils/offerPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { ImagePickerButton } from '../ui/ImagePickerButton.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { Select } from '../ui/Select.tsx';

const ILLUSTRATION_OPTIONS = ITEM_ILLUSTRATIONS.map((illustration) => ({
  value: illustration,
  label: ILLUSTRATION_LABELS[illustration],
}));

interface OfferPhotoFieldProps {
  imageUrl: string | null;
  illustration: ItemIllustration;
  tone: CategoryTone;
  onImageChange: (imageUrl: string | null) => void;
  onIllustrationChange: (illustration: ItemIllustration) => void;
}

/** Photo of the offer, downscaled in the browser; without a photo the chosen illustration is shown. */
export function OfferPhotoField({ imageUrl, illustration, tone, onImageChange, onIllustrationChange }: OfferPhotoFieldProps) {
  const attachment = useImageAttachment();

  return (
    <div>
      <p className="mb-1.5 text-[15px] font-semibold">Fotografie</p>
      <div className="flex flex-wrap items-start gap-4 rounded-2xl border border-dashed border-line p-3.5">
        <ItemPicture illustration={illustration} imageUrl={imageUrl} tone={tone} className="aspect-4/3 w-36 rounded-[10px]" />
        <div className="flex min-w-48 flex-1 flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <ImagePickerButton
              label={imageUrl ? 'Vyměnit fotografii' : 'Nahrát fotografii'}
              size="sm"
              isDisabled={attachment.isProcessing}
              onSelect={(file) => {
                void attachment.select(file).then((prepared) => {
                  if (prepared) onImageChange(prepared);
                });
              }}
            >
              {imageUrl ? 'Vyměnit fotografii' : 'Nahrát fotografii'}
            </ImagePickerButton>
            {imageUrl && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onImageChange(null);
                }}
              >
                Odebrat fotografii
              </Button>
            )}
          </div>
          {attachment.isProcessing && <p className="text-sm text-muted">Zmenšujeme fotografii…</p>}
          {attachment.error && <Alert tone="danger">{attachment.error}</Alert>}
          <Select
            label="Ilustrace, když fotografie chybí"
            isLabelVisible
            options={ILLUSTRATION_OPTIONS}
            value={illustration}
            onChange={onIllustrationChange}
          />
        </div>
      </div>
    </div>
  );
}
