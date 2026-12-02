import { Routes } from '@angular/router';

/** Mounted at /account. */
export const ACCOUNT_ROUTES: Routes = [
  { path: '', redirectTo: 'profile', pathMatch: 'full' },
  {
    path: 'profile',
    loadComponent: () =>
      import('./pages/my-profile/my-profile.component').then((m) => m.MyProfileComponent),
    title: 'حسابي',
  },
  {
    path: 'ratings',
    loadComponent: () => import('./pages/rating/rating.component').then((m) => m.RatingComponent),
    title: 'جميع التقييمات',
  },
  {
    path: 'indebtedness',
    loadComponent: () =>
      import('./pages/indebtedness/indebtedness.component').then((m) => m.IndebtednessComponent),
    title: 'المديونية',
  },
  // The payment number now lives in the sidebar card; keep old links working.
  { path: 'pay-to-bayya', redirectTo: 'indebtedness', pathMatch: 'full' },
];
