import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { authInterceptor } from '../core/interceptors/auth.interceptor';
import { generateOtpCode } from './core/otp-sender';
import { toFormData } from './core/talabat-http';
import { VendorSession } from './core/vendor-session.service';
import { TalabatVendorOrdersService } from './data-access/talabat-vendor-orders.service';
import { ORDER_TRANSITIONS } from './models/enums';
import { OrderDto, Page } from './models/talabat.models';
import { deliveryFee, formatClock, parseUtc } from './shared/format';

describe('Talabat helpers', () => {
  it('deliveryFee: base + perKm × km, rounded to 2 decimals', () => {
    const rule = { baseDeliveryFee: 10, deliveryFeePerKm: 2.335 };
    expect(deliveryFee(rule, 3)).toBe(17.01);
    expect(deliveryFee(rule, 0)).toBe(10);
  });

  it('deliveryFee: free when the subtotal reaches the threshold', () => {
    const rule = { baseDeliveryFee: 10, deliveryFeePerKm: 2, freeDeliveryThreshold: 200 };
    expect(deliveryFee(rule, 5, 199.99)).toBe(20);
    expect(deliveryFee(rule, 5, 200)).toBe(0);
    expect(deliveryFee({ ...rule, freeDeliveryThreshold: null }, 5, 1000)).toBe(20);
  });

  it('parseUtc: treats dates without "Z" as UTC', () => {
    expect(parseUtc('2025-03-01T10:00:00').toISOString()).toBe('2025-03-01T10:00:00.000Z');
    expect(parseUtc('2025-03-01T10:00:00Z').toISOString()).toBe('2025-03-01T10:00:00.000Z');
    expect(parseUtc('2025-03-01T12:00:00+02:00').toISOString()).toBe('2025-03-01T10:00:00.000Z');
  });

  it('formatClock: 24h → 12h Arabic', () => {
    expect(formatClock('18:05')).toBe('6:05 م');
    expect(formatClock('00:30')).toBe('12:30 ص');
  });

  it('toFormData: PascalCase fields, dot decimals, skips empty values', () => {
    const file = new File(['x'], 'logo.png', { type: 'image/png' });
    const data = toFormData({
      Name: 'محل',
      Price: 12.5,
      IsAvailable: false,
      Description: '',
      PriceBefore: null,
      Logo: file,
    });
    expect(data.get('Name')).toBe('محل');
    expect(data.get('Price')).toBe('12.5');
    expect(data.get('IsAvailable')).toBe('false');
    expect(data.has('Description')).toBeFalse();
    expect(data.has('PriceBefore')).toBeFalse();
    expect((data.get('Logo') as File).name).toBe('logo.png');
  });

  it('generateOtpCode: always 4 digits', () => {
    for (let i = 0; i < 50; i++) expect(generateOtpCode()).toMatch(/^\d{4}$/);
  });

  it('final statuses have no actions; Pending can be accepted or rejected', () => {
    expect(ORDER_TRANSITIONS.Delivered).toEqual([]);
    expect(ORDER_TRANSITIONS.Rejected).toEqual([]);
    expect(ORDER_TRANSITIONS.Pending.map((a) => a.to)).toEqual(['Accepted', 'Rejected']);
  });
});

describe('Talabat vendor API wiring', () => {
  let backend: HttpTestingController;
  let session: VendorSession;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    session = TestBed.inject(VendorSession);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  const page = (ids: number[], createdAt: string[], totalPages = 1): Page<OrderDto> => ({
    items: ids.map((id, i) => ({ id, createdAt: createdAt[i] }) as OrderDto),
    page: 1,
    pageSize: 20,
    totalItems: ids.length,
    totalPages,
  });

  it('uses the vendor token (not the supplier one) and stores it separately', () => {
    localStorage.setItem('token', 'supplier-token');
    session.start({
      id: 1,
      fullName: 'x',
      phoneNumber: '0100',
      isActive: true,
      createdAt: '',
      storesCount: 0,
      token: 'vendor-token',
    });
    expect(localStorage.getItem('talabat_vendor_token')).toBe('vendor-token');

    TestBed.inject(TalabatVendorOrdersService).get(5).subscribe();
    const req = backend.expectOne(`${environment.apiUrl}/api/TalabatVendor/orders/5`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer vendor-token');
    req.flush({ data: {} });
  });

  it('a 401 ends only the vendor session', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    localStorage.setItem('token', 'supplier-token');
    session.start({
      id: 1,
      fullName: 'x',
      phoneNumber: '0100',
      isActive: true,
      createdAt: '',
      storesCount: 0,
      token: 'v',
    });

    TestBed.inject(TalabatVendorOrdersService)
      .get(5)
      .subscribe({ error: () => undefined });
    backend
      .expectOne(`${environment.apiUrl}/api/TalabatVendor/orders/5`)
      .flush({ Message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(session.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('token')).toBe('supplier-token');
    expect(navigate).toHaveBeenCalledWith(['/talabat-vendor/login'], {
      queryParams: { expired: 1 },
    });
  });

  it('listByStatuses: one request per status, merged newest-first', () => {
    let result: Page<OrderDto> | undefined;
    TestBed.inject(TalabatVendorOrdersService)
      .listByStatuses(['Accepted', 'Preparing'], { page: 1, pageSize: 20 })
      .subscribe((p) => (result = p));

    const url = `${environment.apiUrl}/api/TalabatVendor/orders`;
    backend
      .expectOne((r) => r.url === url && r.params.get('status') === 'Accepted')
      .flush({ data: page([1], ['2025-01-01T10:00:00'], 2) });
    backend
      .expectOne((r) => r.url === url && r.params.get('status') === 'Preparing')
      .flush({ data: page([2], ['2025-01-01T12:00:00'], 1) });

    expect(result?.items.map((o) => o.id)).toEqual([2, 1]);
    expect(result?.totalPages).toBe(2);
    expect(result?.totalItems).toBe(2);
  });
});
