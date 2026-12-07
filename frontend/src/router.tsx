import { createBrowserRouter, Navigate } from 'react-router';
import { AppLayout } from './components/layout/AppLayout.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { ItemDetailPage } from './pages/ItemDetailPage.tsx';
import { LoanRequestsPage } from './pages/LoanRequestsPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/catalog" replace /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'items/:itemId', element: <ItemDetailPage /> },
      { path: 'requests', element: <LoanRequestsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
