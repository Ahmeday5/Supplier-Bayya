import { Routes } from '@angular/router';

/** Mounted at /orders. */
export const ORDERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/orders/orders.component').then((m) => m.OrdersComponent),
    title: 'الطلبيات',
  },
  {
    // The status is part of the URL because the API can only look orders up per status,
    // so the details page can reload itself from the URL alone (browser refresh works).
    path: ':status/:id',
    loadComponent: () =>
      import('./pages/order-items/order-items.component').then((m) => m.OrderItemsComponent),
    title: 'تفاصيل الطلبية',
  },
];
