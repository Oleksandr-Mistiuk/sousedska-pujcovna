import { Icon } from './Icon.tsx';

interface PhotoThumbnailProps {
  imageUrl: string;
  alt: string;
  onRemove: () => void;
}

/** Preview of a picked photo with a button to drop it again. */
export function PhotoThumbnail({ imageUrl, alt, onRemove }: PhotoThumbnailProps) {
  return (
    <div className="relative">
      <img src={imageUrl} alt={alt} className="size-20 rounded-[10px] object-cover" />
      <button
        type="button"
        aria-label={`Odebrat: ${alt}`}
        onClick={onRemove}
        className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full border border-line bg-card text-ink shadow"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
