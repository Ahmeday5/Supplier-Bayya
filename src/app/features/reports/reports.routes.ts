import { Routes } from '@angular/router';

/** Mounted at /reports. All report pages render inside MainReportComponent's tabs. */
export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/main-report/main-report.component').then((m) => m.MainReportComponent),
    title: 'تقارير الحساب',
    children: [
      { path: '', redirectTo: 'account-statement', pathMatch: 'full' },
      {
        path: 'penalties',
        loadComponent: () =>
          import('./pages/penalties/penalties.component').then((m) => m.PenaltiesComponent),
        title: 'الغرامات',
      },
      {
        path: 'account-statement',
        loadComponent: () =>
          import('./pages/account-statement/account-statement.component').then(
            (m) => m.AccountStatementComponent,
          ),
        title: 'كشف الحساب',
      },
      {
        path: 'returns',
        loadComponent: () =>
          import('./pages/returns/returns.component').then((m) => m.ReturnsComponent),
        title: 'المرتجعات',
      },
      {
        path: 'returns/:id',
        loadComponent: () =>
          import('./pages/return-details/return-details.component').then(
            (m) => m.ReturnDetailsComponent,
          ),
        title: 'تفاصيل المرتجع',
      },
    ],
  },
];
