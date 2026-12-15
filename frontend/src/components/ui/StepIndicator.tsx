import { classNames } from '../../utils/classNames.ts';

interface StepIndicatorProps {
  steps: readonly string[];
  /** Index of the current step, from 0. */
  current: number;
}

/** "1 · Osobní údaje  2 · Dům a byt" above a multi-step form. */
export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <ol className="mb-4 flex flex-wrap gap-2" aria-label="Kroky formuláře">
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? 'step' : undefined}
          className={classNames(
            'rounded-full px-3 py-1 text-[14px] font-semibold',
            index === current ? 'bg-primary-soft text-primary-ink' : 'bg-surface text-muted',
          )}
        >
          {index + 1} · {step}
        </li>
      ))}
    </ol>
  );
}
