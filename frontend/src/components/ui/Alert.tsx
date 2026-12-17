import type { ReactNode } from 'react';
import type { FeedbackTone } from '../../types/feedback.ts';
import { classNames } from '../../utils/classNames.ts';

const TONE_CLASSES: Record<FeedbackTone, string> = {
  info: 'bg-info-soft text-info-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
};

interface AlertProps {
  tone?: FeedbackTone;
  children: ReactNode;
  className?: string | undefined;
}

export function Alert({ tone = 'info', children, className }: AlertProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={classNames('rounded-[10px] px-3.5 py-2.5 text-[15px]', TONE_CLASSES[tone], className)}
    >
      {children}
    </div>
  );
}
