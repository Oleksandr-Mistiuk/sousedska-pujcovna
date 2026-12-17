import { useEffect, useEffectEvent } from 'react';

/**
 * Calls `callback` every `intervalMs` while the page is visible.
 * Keeps screens shared by two parties (e.g. a conversation) up to date.
 */
export function usePolling(callback: () => void, intervalMs: number): void {
  const onTick = useEffectEvent(callback);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') onTick();
    }, intervalMs);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [intervalMs]);
}
