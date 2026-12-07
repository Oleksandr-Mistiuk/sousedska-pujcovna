import { createContext, useContext } from 'react';
import type { Session } from '../services/sessionService.ts';
import type { NavigationCounts } from '../types/navigation.ts';
import type { UserSummary } from '../types/user.ts';

export interface SessionContextValue extends Session {
  demoUsers: UserSummary[];
  navigationCounts: NavigationCounts;
  isSwitchingUser: boolean;
  switchUser: (userId: string) => Promise<void>;
  refreshNavigationCounts: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
