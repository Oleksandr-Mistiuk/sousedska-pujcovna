import { useCallback, useEffect, useState } from 'react';

interface Settled<T> {
  load: () => Promise<T>;
  version: number;
  data: T | undefined;
  error: unknown;
}

export interface AsyncData<T> {
  /** Last successfully loaded data; kept while a reload is in progress to avoid flicker. */
  data: T | undefined;
  error: unknown;
  isLoading: boolean;
  reload: () => void;
}

/**
 * Runs an async loader and tracks its state. Responses of outdated loaders are ignored,
 * so fast-changing inputs (e.g. typing into search) never show stale results.
 * The `load` function must be memoised by the caller (useCallback).
 */
export function useAsyncData<T>(load: () => Promise<T>): AsyncData<T> {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    let isCurrent = true;
    load().then(
      (data) => {
        if (isCurrent) setSettled({ load, version, data, error: undefined });
      },
      (error: unknown) => {
        if (isCurrent) setSettled((previous) => ({ load, version, data: previous?.data, error }));
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [load, version]);

  const reload = useCallback(() => {
    setVersion((value) => value + 1);
  }, []);

  const isLoading = settled?.load !== load || settled.version !== version;

  return {
    data: settled?.data,
    error: isLoading ? undefined : settled.error,
    isLoading,
    reload,
  };
}
