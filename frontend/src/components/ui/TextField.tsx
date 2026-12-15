import { useId } from 'react';
import { FieldMessage } from './FieldMessage.tsx';
import { describedBy, fieldClassNames } from './fieldStyles.ts';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'password' | 'date' | 'time' | 'number';
  /** Browser autofill hint, e.g. `email` or `new-password`. */
  autoComplete?: string;
  /** Values offered while typing (a free value is still allowed). */
  suggestions?: readonly string[];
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
  const { isRequired = false, isDisabled = false, hint, error, autoComplete, suggestions } = props;
  const id = useId();
  const messageId = `${id}-message`;
  const listId = suggestions && suggestions.length > 0 ? `${id}-suggestions` : undefined;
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
        autoComplete={autoComplete}
        list={listId}
        {...describedBy(messageId, hint, error)}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={fieldClassNames(Boolean(error), 'w-full')}
      />
      {listId && (
        <datalist id={listId}>
          {suggestions?.map((suggestion) => <option key={suggestion} value={suggestion} />)}
        </datalist>
      )}
      <FieldMessage id={messageId} hint={hint} error={error} />
    </div>
  );
}
