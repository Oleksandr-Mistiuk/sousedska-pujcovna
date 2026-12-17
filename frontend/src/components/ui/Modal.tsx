import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon.tsx';

interface ModalProps {
  title: string;
  /** Short context under the title, e.g. the item and the neighbour. */
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Modal dialog built on the native <dialog> element: it traps focus,
 * closes on Escape and returns focus to the trigger when it closes.
 */
export function Modal({ title, description, onClose, children }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90vh] w-[min(540px,calc(100%-32px))] rounded-2xl bg-card p-5.5 text-ink shadow-[0_30px_80px_rgba(0,0,0,.35)] backdrop:bg-[rgba(10,16,28,.55)]"
    >
      <div className="mb-1 flex items-start justify-between gap-3">
        <h2 id={titleId} className="text-xl/tight font-bold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Zavřít"
          onClick={onClose}
          className="-mt-1.5 -mr-1.5 grid size-10 flex-none place-items-center rounded-[10px] text-muted hover:bg-surface"
        >
          <Icon name="close" />
        </button>
      </div>
      {description && <p className="mb-3 text-muted">{description}</p>}
      {children}
    </dialog>
  );
}
