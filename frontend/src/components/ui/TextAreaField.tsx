import { useId } from 'react';
import { FieldMessage } from './FieldMessage.tsx';
import { describedBy, fieldClassNames } from './fieldStyles.ts';

interface TextAreaFieldProps {
  label: string;
  /** Muted text next to the label, e.g. "(nepovinné)". */
  labelNote?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  /** Help under the field; replaced by `error` when the value is invalid. */
  hint?: string | undefined;
  error?: string | null | undefined;
}

export function TextAreaField(props: TextAreaFieldProps) {
  const { label, labelNote, placeholder, value, onChange, rows = 3, maxLength, hint, error } = props;
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {label} {labelNote && <span className="font-normal text-muted">{labelNote}</span>}
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        {...describedBy(messageId, hint, error)}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={fieldClassNames(Boolean(error), 'w-full resize-y')}
      />
      <FieldMessage id={messageId} hint={hint} error={error} />
    </div>
  );
}
