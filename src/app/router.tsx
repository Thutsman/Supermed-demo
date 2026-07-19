import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'
import { PageLoader } from '@/components/shared/page-loader'

const DashboardPage = lazy(() => import('@/pages/dashboard/dashboard-page'))
const InventoryPage = lazy(() => import('@/pages/inventory/inventory-page'))
const BranchesPage = lazy(() => import('@/pages/branches/branches-page'))
const SalesPage = lazy(() => import('@/pages/sales/sales-page'))
const CustomersPage = lazy(() => import('@/pages/customers/customers-page'))
const TransfersPage = lazy(() => import('@/pages/transfers/transfers-page'))
const SuppliersPage = lazy(() => import('@/pages/suppliers/suppliers-page'))
const ReportsPage = lazy(() => import('@/pages/reports/reports-page'))
const AnalyticsPage = lazy(() => import('@/pages/analytics/analytics-page'))
const DocumentIntelligencePage = lazy(() => import('@/pages/document-intelligence/document-intelligence-page'))
const SettingsPage = lazy(() => import('@/pages/settings/settings-page'))

function withSuspense(element: React.ReactNode) {
  return <Suspense fallback={<PageLoader />}>{element}</Suspense>
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: withSuspense(<DashboardPage />) },
      { path: 'inventory', element: withSuspense(<InventoryPage />) },
      { path: 'branches', element: withSuspense(<BranchesPage />) },
      { path: 'sales', element: withSuspense(<SalesPage />) },
      { path: 'customers', element: withSuspense(<CustomersPage />) },
      { path: 'transfers', element: withSuspense(<TransfersPage />) },
      { path: 'suppliers', element: withSuspense(<SuppliersPage />) },
      { path: 'reports', element: withSuspense(<ReportsPage />) },
      { path: 'analytics', element: withSuspense(<AnalyticsPage />) },
      { path: 'document-intelligence', element: withSuspense(<DocumentIntelligencePage />) },
      { path: 'settings', element: withSuspense(<SettingsPage />) },
    ],
  },
])
