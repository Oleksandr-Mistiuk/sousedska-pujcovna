import { Navigate, Outlet } from 'react-router';
import { useSession } from '../../hooks/useSession.ts';
import { homePathFor, resolveAccess, type Audience } from '../../utils/access.ts';

/**
 * Route guard of a group of screens. It only shapes the UI – the server refuses the same
 * requests with 403, so a guard can never be the only protection.
 */
export function AccessGuard({ audience }: { audience: Audience }) {
  const { user } = useSession();

  return resolveAccess(user, audience) === 'granted' ? <Outlet /> : <Navigate to={homePathFor(user)} replace />;
}
