import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastViewport } from '../components/ui/ToastViewport.tsx';
import { ToastContext, type ToastMessage, type ToastTone } from '../hooks/useToast.ts';

const TOAST_DURATION_MS = 4300;
const MAX_VISIBLE_TOASTS = 3;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback((message: string, tone: ToastTone = 'neutral') => {
    nextId.current += 1;
    const id = nextId.current;
    setToasts((current) => [...current.slice(-(MAX_VISIBLE_TOASTS - 1)), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, TOAST_DURATION_MS);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext value={value}>
      {children}
      <ToastViewport toasts={toasts} />
    </ToastContext>
  );
}
