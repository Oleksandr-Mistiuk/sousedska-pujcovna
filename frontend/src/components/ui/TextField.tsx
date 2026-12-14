import { useId } from 'react';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'date' | 'time';
  placeholder?: string;
  /** Lower bound for date and time inputs. */
  min?: string;
  maxLength?: number;
  isRequired?: boolean;
}

export function TextField({ label, value, onChange, type = 'text', placeholder, min, maxLength, isRequired = false }: TextFieldProps) {
  const id = useId();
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
        maxLength={maxLength}
        required={isRequired}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-h-11 w-full rounded-[10px] border border-line bg-page px-3 py-2"
      />
    </div>
  );
}
