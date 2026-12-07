import type { CategoryTone, ItemIllustration } from '../../types/item.ts';
import { classNames } from '../../utils/classNames.ts';

/** Simple line drawings from the prototype, used when an item has no photo. */
const ILLUSTRATIONS: Record<ItemIllustration, string> = {
  drill: 'M8 20h28l6 4v8l-6 4H28l-4 16H13l4-16H8zM42 28h14M14 26h10',
  ladder: 'M22 6l-7 52M42 6l7 52M20 18h24M18.6 30h26.8M17 42h30M15.6 54h32.8',
  tent: 'M5 52L32 12l27 40zM32 12v40M24 52l8-14 8 14M2 52h60',
  washer:
    'M12 24h16a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V28a4 4 0 0 1 4-4zM10 52a4 4 0 1 0 8 0a4 4 0 1 0-8 0M23 52a4 4 0 1 0 8 0a4 4 0 1 0-8 0M32 34c10 0 8 12 18 6l6-12M48 24l10 4M14 24v-6h12v6',
  sewing: 'M6 50h52M12 50V22a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v8H24v20M44 30v10M40 40h8M32 23a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  stroller:
    'M10 30h34a17 17 0 0 1-34 0zM10 30a17 17 0 0 1 17-17v17M44 30l6-14h6M14 54a4 4 0 1 0 8 0a4 4 0 1 0-8 0M34 54a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  mower: 'M10 38h32v12H10zM42 40l12-26h5M12 54a4 4 0 1 0 8 0a4 4 0 1 0-8 0M32 54a4 4 0 1 0 8 0a4 4 0 1 0-8 0M16 38v-6h14v6',
  projector:
    'M12 22h40a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V27a5 5 0 0 1 5-5zM36 33a7 7 0 1 0 14 0a7 7 0 1 0-14 0M13 44v6M51 44v6M14 30h14M14 36h10',
  saw: 'M12 38a14 14 0 1 0 28 0a14 14 0 1 0-28 0M23 38a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 20h28l10 10v6H40',
  box: 'M10 22l22-10 22 10v24L32 56 10 46zM10 22l22 10 22-10M32 32v24',
};

const TONE_CLASSES: Record<CategoryTone, string> = {
  tools: 'bg-cat-tools text-cat-tools-ink',
  garden: 'bg-cat-garden text-cat-garden-ink',
  household: 'bg-cat-household text-cat-household-ink',
  kids: 'bg-cat-kids text-cat-kids-ink',
  outdoor: 'bg-cat-outdoor text-cat-outdoor-ink',
  other: 'bg-cat-other text-cat-other-ink',
};

interface ItemPictureProps {
  illustration: ItemIllustration;
  imageUrl: string | null;
  tone: CategoryTone;
  className?: string;
}

/** Item photo, or a category-coloured illustration when no photo is available. */
export function ItemPicture({ illustration, imageUrl, tone, className }: ItemPictureProps) {
  return (
    <span className={classNames('grid place-items-center overflow-hidden', TONE_CLASSES[tone], className)}>
      {imageUrl ? (
        <img src={imageUrl} alt="" className="size-full object-cover" />
      ) : (
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="h-auto w-[46%] fill-none stroke-current stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]"
        >
          <path d={ILLUSTRATIONS[illustration]} />
        </svg>
      )}
    </span>
  );
}
