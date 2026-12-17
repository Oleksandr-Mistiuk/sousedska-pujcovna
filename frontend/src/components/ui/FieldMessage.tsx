import { classNames } from '../../utils/classNames.ts';

interface FieldMessageProps {
  id: string;
  hint?: string | undefined;
  error?: string | null | undefined;
}

/** Hint or validation error under a form field, linked to it by `aria-describedby`. */
export function FieldMessage({ id, hint, error }: FieldMessageProps) {
  const text = error ?? hint;
  if (!text) return null;
  return (
    <p id={id} className={classNames('mt-1 text-[13px]', error ? 'font-semibold text-danger-ink' : 'text-muted')}>
      {text}
    </p>
  );
}
