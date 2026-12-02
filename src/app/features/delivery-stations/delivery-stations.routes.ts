import { Routes } from '@angular/router';

/** Mounted at /delivery-stations. */
export const DELIVERY_STATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/my-delivery-station/my-delivery-station.component').then(
        (m) => m.MyDeliveryStationComponent,
      ),
    title: 'محطات توصيلي',
  },
  {
    path: 'all',
    loadComponent: () =>
      import('./pages/all-delivery-station/all-delivery-station.component').then(
        (m) => m.AllDeliveryStationComponent,
      ),
    title: 'جميع محطات التوصيل',
  },
];
