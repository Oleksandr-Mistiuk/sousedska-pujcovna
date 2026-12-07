import { Icon } from './Icon.tsx';

interface SearchInputProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchInput({ label, placeholder, value, onChange }: SearchInputProps) {
  return (
    <label className="flex min-h-11 flex-[1_1_260px] items-center gap-2 rounded-[10px] border border-line bg-page px-3 text-muted focus-within:border-muted">
      <Icon name="search" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-h-10.5 w-full flex-1 bg-transparent text-ink outline-none"
      />
    </label>
  );
}
