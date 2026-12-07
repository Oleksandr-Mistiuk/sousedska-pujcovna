import { classNames } from '../../utils/classNames.ts';

export function LoadingIndicator({ label = 'Načítání…', fullScreen = false }: { label?: string; fullScreen?: boolean }) {
  return (
    <div
      role="status"
      className={classNames('flex items-center justify-center gap-3 p-8 text-muted', fullScreen && 'min-h-screen')}
    >
      <span className="size-5 animate-spin rounded-full border-2 border-line border-t-primary" aria-hidden="true" />
      {label}
    </div>
  );
}
