import { useId } from 'react';
import { FieldMessage } from './FieldMessage.tsx';
import { describedBy, fieldClassNames } from './fieldStyles.ts';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'date' | 'time' | 'number';
  placeholder?: string;
  /** Bounds of date, time and number inputs. */
  min?: string;
  max?: string;
  step?: string;
  maxLength?: number;
  isRequired?: boolean;
  isDisabled?: boolean;
  /** Short help under the field; replaced by `error` when the value is invalid. */
  hint?: string | undefined;
  error?: string | null | undefined;
}

export function TextField(props: TextFieldProps) {
  const { label, value, onChange, type = 'text', placeholder, min, max, step, maxLength } = props;
  const { isRequired = false, isDisabled = false, hint, error } = props;
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        maxLength={maxLength}
        required={isRequired}
        disabled={isDisabled}
        {...describedBy(messageId, hint, error)}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={fieldClassNames(Boolean(error), 'w-full')}
      />
      <FieldMessage id={messageId} hint={hint} error={error} />
    </div>
  );
}
