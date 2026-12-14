import { createBrowserRouter } from 'react-router';
import { AccessGuard } from './components/layout/AccessGuard.tsx';
import { AppLayout } from './components/layout/AppLayout.tsx';
import { HomeRedirect } from './components/layout/HomeRedirect.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { EscalationsPage } from './pages/EscalationsPage.tsx';
import { ItemDetailPage } from './pages/ItemDetailPage.tsx';
import { LoanRequestsPage } from './pages/LoanRequestsPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { MyLoansPage } from './pages/MyLoansPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomeRedirect /> },
      {
        // Verified residents of a building.
        element: <AccessGuard audience="resident" />,
        children: [
          { path: 'catalog', element: <CatalogPage /> },
          { path: 'items/:itemId', element: <ItemDetailPage /> },
          { path: 'loans', element: <MyLoansPage /> },
          { path: 'requests', element: <LoanRequestsPage /> },
          { path: 'messages/:loanId?', element: <MessagesPage /> },
        ],
      },
      {
        element: <AccessGuard audience="globalAdmin" />,
        children: [{ path: 'admin/escalations', element: <EscalationsPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
