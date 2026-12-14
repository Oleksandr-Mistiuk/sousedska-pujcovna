import { useId } from 'react';

interface TextAreaFieldProps {
  label: string;
  hint?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
}

export function TextAreaField({ label, hint, placeholder, value, onChange, rows = 3, maxLength }: TextAreaFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {label} {hint && <span className="font-normal text-muted">{hint}</span>}
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-h-11 w-full resize-y rounded-[10px] border border-line bg-page px-3 py-2"
      />
    </div>
  );
}
