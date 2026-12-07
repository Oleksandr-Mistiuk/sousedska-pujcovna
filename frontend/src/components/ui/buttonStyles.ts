import { classNames } from '../../utils/classNames.ts';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger';
export type ButtonSize = 'md' | 'sm';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-primary bg-primary text-white hover:brightness-110',
  secondary: 'border-line bg-page text-ink hover:border-muted',
  success: 'border-success bg-success text-white hover:brightness-110',
  danger: 'border-current bg-page text-danger-ink hover:bg-danger-soft',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 py-2',
  sm: 'min-h-9.5 px-3 py-1.5 text-sm',
};

export function buttonClassNames(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return classNames(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border font-semibold transition',
    'disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
  );
}
