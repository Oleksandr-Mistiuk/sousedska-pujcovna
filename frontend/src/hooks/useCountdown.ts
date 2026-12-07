import { useEffect, useEffectEvent, useState } from 'react';

const TICK_MS = 1000;

/**
 * Remaining milliseconds until `expiresAt`, updated every second.
 * Calls `onExpire` once when the deadline passes. Returns `null` without a deadline.
 */
export function useCountdown(expiresAt: string | null, onExpire: () => void): number | null {
  const [now, setNow] = useState(() => Date.now());
  const handleExpire = useEffectEvent(onExpire);

  useEffect(() => {
    if (expiresAt === null) return undefined;
    const deadline = Date.parse(expiresAt);

    let intervalId = 0;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) {
        window.clearInterval(intervalId);
        handleExpire();
      }
    };
    // First tick right away, so a fresh deadline is never shown against a stale clock.
    const timeoutId = window.setTimeout(tick, 0);
    intervalId = window.setInterval(tick, TICK_MS);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [expiresAt]);

  return expiresAt === null ? null : Math.max(0, Date.parse(expiresAt) - now);
}
