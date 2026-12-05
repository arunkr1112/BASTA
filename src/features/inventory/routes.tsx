import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const InventoryDashboard = lazy(() => import('@/features/inventory/pages/inventory-dashboard-page').then((m) => ({ default: m.InventoryDashboardPage })));
const Stock = lazy(() => import('@/features/inventory/pages/stock-page').then((m) => ({ default: m.StockPage })));
const Purchase = lazy(() => import('@/features/inventory/pages/purchase-page').then((m) => ({ default: m.PurchasePage })));
const Issues = lazy(() => import('@/features/inventory/pages/issues-page').then((m) => ({ default: m.IssuesPage })));
const Assets = lazy(() => import('@/features/inventory/pages/assets-page').then((m) => ({ default: m.AssetsPage })));
const Shop = lazy(() => import('@/features/inventory/pages/shop-page').then((m) => ({ default: m.ShopPage })));

export const inventoryRoutes: RouteObject[] = [
  { path: '/inventory/dashboard', element: <RequirePermission permission="inventory:view"><InventoryDashboard /></RequirePermission> },
  { path: '/inventory/stock', element: <RequirePermission permission="inventory:view"><Stock /></RequirePermission> },
  { path: '/inventory/purchase', element: <RequirePermission permission="inventory:purchase"><Purchase /></RequirePermission> },
  { path: '/inventory/issues', element: <RequirePermission permission="inventory:issue"><Issues /></RequirePermission> },
  { path: '/inventory/assets', element: <RequirePermission permission="inventory:assets"><Assets /></RequirePermission> },
  { path: '/inventory/shop', element: <RequirePermission permission="inventory:view"><Shop /></RequirePermission> },
];
