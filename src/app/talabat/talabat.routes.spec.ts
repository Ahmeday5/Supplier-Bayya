import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { VendorSession } from './core/vendor-session.service';
import { TALABAT_VENDOR_ROUTES } from './talabat.routes';

/**
 * Regression: the bare /talabat-vendor URL used to match the empty-path auth layout
 * and showed an empty page after login.
 */
describe('Talabat vendor routes', () => {
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'talabat-vendor', children: TALABAT_VENDOR_ROUTES }])],
    });
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.clear());

  it('sends a logged-in vendor from /talabat-vendor to the dashboard', async () => {
    TestBed.inject(VendorSession).start({
      id: 1,
      fullName: 'x',
      phoneNumber: '0100',
      isActive: true,
      createdAt: '',
      storesCount: 0,
      token: 't',
    });

    await router.navigateByUrl('/talabat-vendor');
    expect(router.url).toBe('/talabat-vendor/dashboard');
  });

  it('sends a guest from /talabat-vendor to the login page', async () => {
    await router.navigateByUrl('/talabat-vendor');
    expect(router.url.startsWith('/talabat-vendor/login')).toBeTrue();
  });

  it('keeps a logged-in vendor away from the login page', async () => {
    TestBed.inject(VendorSession).start({
      id: 1,
      fullName: 'x',
      phoneNumber: '0100',
      isActive: true,
      createdAt: '',
      storesCount: 0,
      token: 't',
    });

    await router.navigateByUrl('/talabat-vendor/login');
    expect(router.url).toBe('/talabat-vendor/dashboard');
  });
});
