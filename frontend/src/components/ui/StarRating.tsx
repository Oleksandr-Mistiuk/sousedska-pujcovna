import { Icon } from './Icon.tsx';

/** Read-only star rating, e.g. of a published review. */
export function StarRating({ stars, max }: { stars: number; max: number }) {
  return (
    <span role="img" aria-label={`${String(stars)} z ${String(max)} hvězdiček`} className="inline-flex text-highlight-ring">
      {Array.from({ length: max }, (_, index) => (
        <Icon key={index} name="star" size={16} isFilled={index < stars} />
      ))}
    </span>
  );
}
