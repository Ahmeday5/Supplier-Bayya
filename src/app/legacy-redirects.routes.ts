import { Routes } from '@angular/router';

/**
 * Old URLs (before the kebab-case route cleanup) → new URLs,
 * so existing bookmarks and shared links keep working.
 * Safe to delete once nobody uses the old links anymore.
 */
export const LEGACY_REDIRECTS: Routes = [
  // Old details URL had no status, so the order can't be located → go to the list.
  { path: 'orders-details/:id', redirectTo: '/orders' },

  { path: 'Categoires', redirectTo: '/products/categories', pathMatch: 'full' },
  { path: 'products-category/:categoryName', redirectTo: '/products/categories/:categoryName' },

  { path: 'Indebtedness', redirectTo: '/account/indebtedness', pathMatch: 'full' },
  { path: 'PayToBayya', redirectTo: '/account/indebtedness', pathMatch: 'full' },
  { path: 'MyProfile', redirectTo: '/account/profile', pathMatch: 'full' },
  { path: 'ratings', redirectTo: '/account/ratings', pathMatch: 'full' },

  { path: 'MyDeliveryStation', redirectTo: '/delivery-stations', pathMatch: 'full' },
  { path: 'AllDeliveryStation', redirectTo: '/delivery-stations/all', pathMatch: 'full' },

  { path: 'Penalties', redirectTo: '/reports/penalties', pathMatch: 'full' },
  { path: 'report', redirectTo: '/reports', pathMatch: 'full' },
  { path: 'report/penalties', redirectTo: '/reports/penalties' },
  { path: 'report/account-statement', redirectTo: '/reports/account-statement' },
  { path: 'report/returns', redirectTo: '/reports/returns' },
  { path: 'report/return-details/:id', redirectTo: '/reports/returns/:id' },
];
