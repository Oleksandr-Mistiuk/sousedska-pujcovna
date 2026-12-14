import { Navigate, Outlet } from 'react-router';
import { useSession } from '../../hooks/useSession.ts';
import { homePathFor, resolveAccess, type Audience } from '../../utils/access.ts';
import { VerificationRequiredNotice } from './VerificationRequiredNotice.tsx';

/**
 * Route guard of a group of screens. It only shapes the UI – the server refuses the same
 * requests with 403, so a guard can never be the only protection.
 */
export function AccessGuard({ audience }: { audience: Audience }) {
  const { user } = useSession();

  switch (resolveAccess(user, audience)) {
    case 'granted':
      return <Outlet />;
    case 'verificationRequired':
      return <VerificationRequiredNotice status={user.status} />;
    case 'redirectHome':
      return <Navigate to={homePathFor(user)} replace />;
  }
}
