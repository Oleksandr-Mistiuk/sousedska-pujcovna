import { Outlet } from 'react-router';
import { useSession } from '../../hooks/useSession.ts';
import { DemoUserSwitcher } from './DemoUserSwitcher.tsx';
import { Sidebar } from './Sidebar.tsx';

export function AppLayout() {
  const { user } = useSession();

  return (
    <div className="min-h-screen">
      <DemoUserSwitcher />
      <div className="mx-auto grid max-w-350 grid-cols-[minmax(0,1fr)] md:grid-cols-[252px_minmax(0,1fr)] md:bg-[linear-gradient(90deg,var(--color-page)_251px,var(--color-line)_251px_252px,transparent_252px)]">
        <Sidebar />
        {/* Remount pages for a different user so no state leaks between accounts. */}
        <main key={user.id} className="w-full max-w-295 p-[clamp(18px,3vw,36px)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
