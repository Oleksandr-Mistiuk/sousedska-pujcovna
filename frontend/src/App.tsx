import { RouterProvider } from 'react-router/dom';
import { SessionProvider } from './providers/SessionProvider.tsx';
import { ToastProvider } from './providers/ToastProvider.tsx';
import { router } from './router.tsx';

export function App() {
  return (
    <ToastProvider>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </ToastProvider>
  );
}
