import { classNames } from '../../utils/classNames.ts';
import { Icon } from './Icon.tsx';

interface StarRatingInputProps {
  label: string;
  /** 0 = nothing chosen yet. */
  value: number;
  max: number;
  onChange: (stars: number) => void;
}

/** Star picker built from radio buttons, so it works with the keyboard and screen readers. */
export function StarRatingInput({ label, value, max, onChange }: StarRatingInputProps) {
  return (
    <fieldset className="my-2">
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-1">
        {Array.from({ length: max }, (_, index) => index + 1).map((stars) => (
          <label
            key={stars}
            className={classNames(
              'grid size-11 cursor-pointer place-items-center rounded-[10px] has-focus-visible:outline-3 has-focus-visible:outline-highlight',
              stars <= value ? 'text-highlight-ring' : 'text-muted hover:text-ink',
            )}
          >
            <input
              type="radio"
              name={label}
              value={stars}
              checked={stars === value}
              aria-label={`${String(stars)} z ${String(max)}`}
              onChange={() => {
                onChange(stars);
              }}
              className="sr-only"
            />
            <Icon name="star" size={30} isFilled={stars <= value} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
