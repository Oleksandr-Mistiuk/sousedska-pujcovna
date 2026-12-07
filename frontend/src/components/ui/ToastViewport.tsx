import type { ToastMessage, ToastTone } from '../../hooks/useToast.ts';
import { classNames } from '../../utils/classNames.ts';

const TONE_CLASSES: Record<ToastTone, string> = {
  neutral: 'border-l-highlight',
  success: 'border-l-toast-success',
  danger: 'border-l-toast-danger',
};

export function ToastViewport({ toasts }: { toasts: ToastMessage[] }) {
  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-60 flex max-w-[min(380px,calc(100vw-32px))] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={classNames(
            'animate-toast-in rounded-xl border-l-[5px] bg-chrome px-4 py-3 text-[15px] text-white shadow-[0_10px_30px_rgba(0,0,0,.28)]',
            TONE_CLASSES[toast.tone],
          )}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
