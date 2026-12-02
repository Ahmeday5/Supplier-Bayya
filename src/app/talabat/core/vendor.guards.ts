import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { VENDOR_LOGIN_URL, VendorSession } from './vendor-session.service';

/** VendorAuthGuard: store-owner pages require a vendor session. */
export const vendorAuthGuard: CanActivateFn = (_route, state) =>
  inject(VendorSession).isLoggedIn() ||
  inject(Router).createUrlTree([VENDOR_LOGIN_URL], { queryParams: { returnUrl: state.url } });

/** Login/register pages are for guests only. */
export const vendorGuestGuard: CanActivateFn = () =>
  !inject(VendorSession).isLoggedIn() ||
  inject(Router).createUrlTree(['/talabat-vendor/dashboard']);
