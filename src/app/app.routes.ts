import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './core/layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './core/layouts/main-layout/main-layout.component';
import { authGuard } from './core/guards/auth.guard';
import { LEGACY_REDIRECTS } from './legacy-redirects.routes';

/**
 * App shell routes only. Each feature owns its pages in `features/<name>/<name>.routes.ts`
 * and is lazy-loaded as one chunk.
 */
export const routes: Routes = [
  // Before login
  {
    path: 'auth',
    component: AuthLayoutComponent,
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // Store owners (restaurants / supermarkets / pharmacies) — a separate dashboard
  // with its own login and session. Must come before the supplier '' route.
  {
    path: 'talabat-vendor',
    loadChildren: () => import('./talabat/talabat.routes').then((m) => m.TALABAT_VENDOR_ROUTES),
  },

  // Old URLs → new URLs (bookmarks)
  ...LEGACY_REDIRECTS,

  // After login
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'orders', pathMatch: 'full' },
      {
        path: 'orders',
        loadChildren: () => import('./features/orders/orders.routes').then((m) => m.ORDERS_ROUTES),
      },
      {
        path: 'products',
        loadChildren: () =>
          import('./features/products/products.routes').then((m) => m.PRODUCTS_ROUTES),
      },
      {
        path: 'delivery-stations',
        loadChildren: () =>
          import('./features/delivery-stations/delivery-stations.routes').then(
            (m) => m.DELIVERY_STATIONS_ROUTES,
          ),
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./features/reports/reports.routes').then((m) => m.REPORTS_ROUTES),
      },
      {
        path: 'account',
        loadChildren: () =>
          import('./features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
      },
    ],
  },

  // Fallback
  { path: '**', redirectTo: '/auth/login' },
];
