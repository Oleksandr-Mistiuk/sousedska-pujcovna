import { useId } from 'react';
import { classNames } from '../../utils/classNames.ts';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  isDisabled?: boolean;
}

interface SelectProps<T extends string> {
  label: string;
  options: readonly SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Shows the label above the field (form layout); otherwise it is only announced. */
  isLabelVisible?: boolean;
}

export function Select<T extends string>(props: SelectProps<T>) {
  const id = useId();
  const select = <SelectInput {...props} id={id} />;
  if (!props.isLabelVisible) return select;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {props.label}
      </label>
      {select}
    </div>
  );
}

function SelectInput<T extends string>({ label, options, value, onChange, isLabelVisible, id }: SelectProps<T> & { id: string }) {
  return (
    <select
      id={id}
      aria-label={isLabelVisible ? undefined : label}
      value={value}
      onChange={(event) => {
        const selected = options.find((option) => option.value === event.target.value);
        if (selected) onChange(selected.value);
      }}
      className={classNames('min-h-11 rounded-[10px] border border-line bg-page px-3 py-2', isLabelVisible && 'w-full')}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.isDisabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
