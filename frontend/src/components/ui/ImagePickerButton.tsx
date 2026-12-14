import type { ReactNode } from 'react';
import { classNames } from '../../utils/classNames.ts';
import { buttonClassNames, type ButtonSize, type ButtonVariant } from './buttonStyles.ts';

interface ImagePickerButtonProps {
  /** Accessible name of the file input. */
  label: string;
  onSelect: (file: File) => void;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isDisabled?: boolean;
}

/** Button-styled file input for one photo. */
export function ImagePickerButton(props: ImagePickerButtonProps) {
  const { variant = 'secondary', size = 'md', isDisabled = false } = props;
  return (
    <label
      title={props.label}
      className={classNames(
        buttonClassNames(variant, size),
        'cursor-pointer focus-within:outline-3 focus-within:outline-highlight',
        isDisabled && 'pointer-events-none opacity-45',
      )}
    >
      {props.children}
      <input
        type="file"
        accept="image/*"
        aria-label={props.label}
        disabled={isDisabled}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Reset, so picking the same file again fires another change.
          event.target.value = '';
          if (file) props.onSelect(file);
        }}
      />
    </label>
  );
}
