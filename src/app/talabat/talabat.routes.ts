import { Routes } from '@angular/router';
import { vendorAuthGuard, vendorGuestGuard } from './core/vendor.guards';

/**
 * Store-owner (Talabat vendor) area, mounted at /talabat-vendor and lazy-loaded as
 * its own chunk. Fully separate from the supplier dashboard: own login, token,
 * guard and layout.
 */
export const TALABAT_VENDOR_ROUTES: Routes = [
  // /talabat-vendor itself → the dashboard (guests are sent to login by the guard).
  // Must come first: otherwise the empty-path auth layout below would match the bare
  // URL and render with an empty outlet.
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

  // ── Before login ──
  {
    path: '',
    loadComponent: () =>
      import('./auth/vendor-auth-layout.component').then((m) => m.VendorAuthLayoutComponent),
    children: [
      {
        path: 'login',
        canActivate: [vendorGuestGuard],
        loadComponent: () => import('./auth/vendor-login.page').then((m) => m.VendorLoginPage),
        title: 'دخول أصحاب المحلات',
      },
      {
        path: 'register',
        canActivate: [vendorGuestGuard],
        loadComponent: () =>
          import('./auth/vendor-register.page').then((m) => m.VendorRegisterPage),
        title: 'تسجيل محل جديد',
      },
      {
        path: 'pending-activation',
        loadComponent: () =>
          import('./auth/pending-activation.page').then((m) => m.PendingActivationPage),
        title: 'في انتظار التفعيل',
      },
    ],
  },

  // ── After login ──
  {
    path: '',
    canActivate: [vendorAuthGuard],
    loadComponent: () =>
      import('./layout/vendor-layout.component').then((m) => m.VendorLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/vendor-dashboard.page').then((m) => m.VendorDashboardPage),
        title: 'لوحة التحكم',
      },
      {
        path: 'stores',
        loadComponent: () => import('./pages/stores/stores.page').then((m) => m.StoresPage),
        title: 'محلاتي',
      },
      {
        path: 'stores/:storeId',
        loadComponent: () =>
          import('./pages/store-workspace/store-workspace.page').then((m) => m.StoreWorkspacePage),
        children: [
          { path: '', redirectTo: 'overview', pathMatch: 'full' },
          {
            path: 'overview',
            loadComponent: () =>
              import('./pages/store-workspace/store-overview.page').then(
                (m) => m.StoreOverviewPage,
              ),
            title: 'إدارة المحل',
          },
          {
            path: 'branches',
            loadComponent: () =>
              import('./pages/branches/branches.page').then((m) => m.BranchesPage),
            title: 'الفروع والتوصيل',
          },
          {
            path: 'products',
            loadComponent: () =>
              import('./pages/products/products.page').then((m) => m.ProductsPage),
            title: 'المنتجات',
          },
        ],
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/orders/orders.page').then((m) => m.VendorOrdersPage),
        title: 'الطلبات',
      },
      {
        path: 'orders/:orderId',
        loadComponent: () =>
          import('./pages/orders/order-details.page').then((m) => m.OrderDetailsPage),
        title: 'تفاصيل الطلب',
      },
      {
        path: 'forbidden',
        loadComponent: () => import('./pages/forbidden.page').then((m) => m.VendorForbiddenPage),
        title: 'غير مسموح',
      },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];
