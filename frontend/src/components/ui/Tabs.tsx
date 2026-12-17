import { classNames } from '../../utils/classNames.ts';

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

interface TabsProps<T extends string> {
  label: string;
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Underlined tabs switching between views of one page. */
export function Tabs<T extends string>({ label, options, value, onChange }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="mb-4.5 flex gap-1 overflow-x-auto border-b border-line">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => {
              onChange(option.value);
            }}
            className={classNames(
              'min-h-11.5 border-b-3 px-3.5 py-2.5 font-semibold whitespace-nowrap',
              isSelected ? 'border-primary text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
