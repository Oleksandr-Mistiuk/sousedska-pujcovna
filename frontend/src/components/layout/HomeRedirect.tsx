import { Navigate } from 'react-router';
import { useSession } from '../../hooks/useSession.ts';
import { homePathFor } from '../../utils/access.ts';

/** Sends every account to its own landing page. */
export function HomeRedirect() {
  const { user } = useSession();
  return <Navigate to={homePathFor(user)} replace />;
}
