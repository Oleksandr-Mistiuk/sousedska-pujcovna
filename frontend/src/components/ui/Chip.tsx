import type { ReactNode } from 'react';
import { classNames } from '../../utils/classNames.ts';

interface ChipProps {
  isSelected: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** Toggle button used for filters. */
export function Chip({ isSelected, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={classNames(
        'min-h-9.5 rounded-full border px-3.5 py-1.5 font-medium transition-colors',
        isSelected ? 'border-accent bg-accent text-white' : 'border-line bg-page hover:border-muted',
      )}
    >
      {children}
    </button>
  );
}
