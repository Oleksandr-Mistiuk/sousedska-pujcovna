import { useId } from 'react';
import { FieldMessage } from './FieldMessage.tsx';
import { describedBy } from './fieldStyles.ts';

interface CheckboxProps {
  label: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
  isDisabled?: boolean;
  /** Validation error under the box (e.g. a required consent). */
  error?: string | null | undefined;
}

/** Labelled checkbox; long labels wrap next to the box. */
export function Checkbox({ label, isChecked, onChange, isDisabled = false, error }: CheckboxProps) {
  const messageId = `${useId()}-message`;
  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 py-1.5 has-disabled:cursor-not-allowed has-disabled:opacity-60">
        <input
          type="checkbox"
          checked={isChecked}
          disabled={isDisabled}
          {...describedBy(messageId, undefined, error)}
          onChange={(event) => {
            onChange(event.target.checked);
          }}
          className="size-5 flex-none accent-primary"
        />
        <span>{label}</span>
      </label>
      <FieldMessage id={messageId} error={error} />
    </div>
  );
}
