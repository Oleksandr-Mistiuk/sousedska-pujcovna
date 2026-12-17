import { classNames } from '../../utils/classNames.ts';

/** Shared look of text inputs, text areas and selects; an invalid field gets a red border. */
export function fieldClassNames(hasError: boolean, extra?: string): string {
  return classNames(
    'min-h-11 rounded-[10px] border bg-page px-3 py-2 disabled:opacity-60',
    hasError ? 'border-danger-ink' : 'border-line',
    extra,
  );
}

/** ARIA attributes of a field that shows a hint or an error under itself. */
export function describedBy(messageId: string, hint: string | undefined, error: string | null | undefined) {
  const hasMessage = Boolean(error ?? hint);
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': hasMessage ? messageId : undefined,
  };
}
