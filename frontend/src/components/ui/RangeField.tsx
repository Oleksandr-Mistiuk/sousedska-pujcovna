import { useId } from 'react';

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Spoken value, e.g. an amount with its currency. */
  valueText: string;
}

/** Labelled slider. */
export function RangeField({ label, value, min, max, step, onChange, valueText }: RangeFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
        className="h-11 w-full cursor-pointer accent-primary"
      />
    </div>
  );
}
