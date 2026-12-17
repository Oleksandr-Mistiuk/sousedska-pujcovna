import { useId } from 'react';
import { FieldMessage } from './FieldMessage.tsx';
import { describedBy, fieldClassNames } from './fieldStyles.ts';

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
  /** Help under a visibly labelled field; replaced by `error` when the value is invalid. */
  hint?: string | undefined;
  error?: string | null | undefined;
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
      <FieldMessage id={`${id}-message`} hint={props.hint} error={props.error} />
    </div>
  );
}

function SelectInput<T extends string>(props: SelectProps<T> & { id: string }) {
  const { label, options, value, onChange, isLabelVisible, hint, error, id } = props;
  return (
    <select
      id={id}
      aria-label={isLabelVisible ? undefined : label}
      value={value}
      {...(isLabelVisible ? describedBy(`${id}-message`, hint, error) : {})}
      onChange={(event) => {
        const selected = options.find((option) => option.value === event.target.value);
        if (selected) onChange(selected.value);
      }}
      className={fieldClassNames(Boolean(error), isLabelVisible ? 'w-full' : undefined)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.isDisabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
