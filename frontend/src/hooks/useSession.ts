import { createContext, useContext } from 'react';
import type { Session } from '../services/sessionService.ts';
import type { NavigationCounts } from '../types/navigation.ts';
import type { Building, DemoUser } from '../types/user.ts';

export interface SessionContextValue extends Session {
  demoUsers: DemoUser[];
  navigationCounts: NavigationCounts;
  isSwitchingUser: boolean;
  switchUser: (userId: string) => Promise<void>;
  /** Reloads the signed-in account after its status or role changed (registration, approval, new role). */
  refreshSession: () => Promise<void>;
  refreshNavigationCounts: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}

/** Building of the signed-in resident; only for screens behind the resident route guard. */
export function useResidentBuilding(): Building {
  const { building } = useSession();
  if (!building) throw new Error('useResidentBuilding must be used on resident screens only');
  return building;
}
