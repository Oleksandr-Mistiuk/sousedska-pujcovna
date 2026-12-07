import { classNames } from '../../utils/classNames.ts';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-[10px] border border-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => {
            onChange(option.value);
          }}
          className={classNames(
            'min-h-10.5 px-3.5 font-medium',
            option.value === value ? 'bg-ink text-page' : 'bg-page hover:bg-surface',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
