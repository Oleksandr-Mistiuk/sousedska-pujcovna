import { createBrowserRouter } from 'react-router';
import { AccessGuard } from './components/layout/AccessGuard.tsx';
import { AppLayout } from './components/layout/AppLayout.tsx';
import { HomeRedirect } from './components/layout/HomeRedirect.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { DisputeDetailPage } from './pages/DisputeDetailPage.tsx';
import { ItemDetailPage } from './pages/ItemDetailPage.tsx';
import { LoanRequestsPage } from './pages/LoanRequestsPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { MyLoansPage } from './pages/MyLoansPage.tsx';
import { MyOffersPage } from './pages/MyOffersPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { OfferFormPage } from './pages/OfferFormPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { RegistrationPage } from './pages/RegistrationPage.tsx';

/*
 * Screens of the administrators are loaded on first use (`lazy`), so residents – most of the users –
 * download only their own part of the application.
 */
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomeRedirect /> },
      {
        // Accounts without a verified membership: registration and its state (UC14).
        element: <AccessGuard audience="newcomer" />,
        children: [{ path: 'registration', element: <RegistrationPage /> }],
      },
      {
        // Verified residents of a building.
        element: <AccessGuard audience="resident" />,
        children: [
          { path: 'catalog', element: <CatalogPage /> },
          { path: 'items/:itemId', element: <ItemDetailPage /> },
          { path: 'loans', element: <MyLoansPage /> },
          { path: 'requests', element: <LoanRequestsPage /> },
          { path: 'messages/:loanId?', element: <MessagesPage /> },
          { path: 'offers', element: <MyOffersPage /> },
          { path: 'offers/new', element: <OfferFormPage /> },
          { path: 'offers/:itemId/edit', element: <OfferFormPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
      {
        // Local administrator of the building (UC10, UC13, UC15, UC16).
        element: <AccessGuard audience="localAdmin" />,
        children: [
          { path: 'building/community', lazy: async () => ({ Component: (await import('./pages/CommunityPage.tsx')).CommunityPage }) },
          { path: 'building/catalog', lazy: async () => ({ Component: (await import('./pages/BuildingCatalogPage.tsx')).BuildingCatalogPage }) },
          { path: 'building/disputes', lazy: async () => ({ Component: (await import('./pages/DisputesPage.tsx')).DisputesPage }) },
          { path: 'building/disputes/:disputeId', element: <DisputeDetailPage /> },
        ],
      },
      {
        // Global administrator of the platform (UC15, UC17).
        element: <AccessGuard audience="globalAdmin" />,
        children: [
          { path: 'admin/overview', lazy: async () => ({ Component: (await import('./pages/PlatformOverviewPage.tsx')).PlatformOverviewPage }) },
          { path: 'admin/escalations', lazy: async () => ({ Component: (await import('./pages/EscalationsPage.tsx')).EscalationsPage }) },
          { path: 'admin/escalations/:disputeId', element: <DisputeDetailPage /> },
          { path: 'admin/audit', lazy: async () => ({ Component: (await import('./pages/AuditLogPage.tsx')).AuditLogPage }) },
          { path: 'admin/code-lists', lazy: async () => ({ Component: (await import('./pages/CodeListsPage.tsx')).CodeListsPage }) },
          { path: 'admin/blocks', lazy: async () => ({ Component: (await import('./pages/AccountBlocksPage.tsx')).AccountBlocksPage }) },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
