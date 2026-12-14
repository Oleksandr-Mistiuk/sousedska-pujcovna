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
};

export function SessionProvider({ children }: { children: ReactNode }) {
  const initial = useAsyncData(loadInitialSession);
  const [switchedSession, setSwitchedSession] = useState<Session | null>(null);
  const [isSwitchingUser, setIsSwitchingUser] = useState(false);

  const counts = useAsyncData(getNavigationCounts);
  const reloadCounts = counts.reload;
  const session = switchedSession ?? initial.data?.session;

  const switchUser = useCallback(async (nextUserId: string) => {
    setIsSwitchingUser(true);
    try {
      setSwitchedSession(await switchDemoUser(nextUserId));
      reloadCounts();
    } finally {
      setIsSwitchingUser(false);
    }
  }, [reloadCounts]);

  const value = useMemo<SessionContextValue | null>(
    () =>
      session && initial.data
        ? {
            ...session,
            demoUsers: initial.data.demoUsers,
            navigationCounts: counts.data ?? EMPTY_COUNTS,
            isSwitchingUser,
            switchUser,
            refreshNavigationCounts: counts.reload,
          }
        : null,
    [session, initial.data, counts.data, counts.reload, isSwitchingUser, switchUser],
  );

  if (!value) return <LoadingIndicator label="Načítání aplikace…" fullScreen />;

  return <SessionContext value={value}>{children}</SessionContext>;
}
