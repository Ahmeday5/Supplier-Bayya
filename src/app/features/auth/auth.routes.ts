import { Routes } from '@angular/router';
import { loginGuard } from '../../core/guards/auth.guard';

/** Mounted at /auth (inside AuthLayoutComponent). */
export const AUTH_ROUTES: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [loginGuard],
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
    title: 'تسجيل الدخول',
  },
];
