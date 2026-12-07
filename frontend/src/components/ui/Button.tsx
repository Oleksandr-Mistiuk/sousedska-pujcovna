import type { ButtonHTMLAttributes } from 'react';
import { classNames } from '../../utils/classNames.ts';
import { buttonClassNames, type ButtonSize, type ButtonVariant } from './buttonStyles.ts';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={classNames(buttonClassNames(variant, size), className)} {...props} />;
}
