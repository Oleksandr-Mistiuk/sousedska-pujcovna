import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { useAsyncData } from '../hooks/useAsyncData.ts';
import { SessionContext, type SessionContextValue } from '../hooks/useSession.ts';
import {
  getNavigationCounts,
  getSession,
  listDemoUsers,
  switchDemoUser,
  type Session,
} from '../services/sessionService.ts';
import type { NavigationCounts } from '../types/navigation.ts';
import type { DemoUser } from '../types/user.ts';

interface InitialSession {
  session: Session;
  demoUsers: DemoUser[];
}

async function loadInitialSession(): Promise<InitialSession> {
  const [session, demoUsers] = await Promise.all([getSession(), listDemoUsers()]);
  return { session, demoUsers };
}

const EMPTY_COUNTS: NavigationCounts = {
  pendingLoanRequests: 0,
  loansNeedingAction: 0,
  disputesToDecide: 0,
  escalatedDisputes: 0,
  communityRequests: 0,
  candidaciesToReview: 0,
  pendingNominations: 0,
};

export function SessionProvider({ children }: { children: ReactNode }) {
  const initial = useAsyncData(loadInitialSession);
  /** Replaces the initial session after switching the user or after a change of the account itself. */
  const [reloaded, setReloaded] = useState<InitialSession | null>(null);
  const [isSwitchingUser, setIsSwitchingUser] = useState(false);

  const counts = useAsyncData(getNavigationCounts);
  const reloadCounts = counts.reload;
  const current = reloaded ?? initial.data;

  const refreshSession = useCallback(async () => {
    setReloaded(await loadInitialSession());
    reloadCounts();
  }, [reloadCounts]);

  const switchUser = useCallback(
    async (nextUserId: string) => {
      setIsSwitchingUser(true);
      try {
        await switchDemoUser(nextUserId);
        await refreshSession();
      } finally {
        setIsSwitchingUser(false);
      }
    },
    [refreshSession],
  );

  const value = useMemo<SessionContextValue | null>(
    () =>
      current
        ? {
            ...current.session,
            demoUsers: current.demoUsers,
            navigationCounts: counts.data ?? EMPTY_COUNTS,
            isSwitchingUser,
            switchUser,
            refreshSession,
            refreshNavigationCounts: counts.reload,
          }
        : null,
    [current, counts.data, counts.reload, isSwitchingUser, switchUser, refreshSession],
  );

  if (!value) return <LoadingIndicator label="Načítání aplikace…" fullScreen />;

  return <SessionContext value={value}>{children}</SessionContext>;
}
