import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { authInterceptor } from '../core/interceptors/auth.interceptor';
import { generateOtpCode } from './core/otp-sender';
import { toFormData } from './core/talabat-http';
import { VendorSession } from './core/vendor-session.service';
import { TalabatProductsService } from './data-access/talabat-products.service';
import { TalabatStoresService } from './data-access/talabat-stores.service';
import { TalabatVendorOrdersService } from './data-access/talabat-vendor-orders.service';
import { ORDER_TRANSITIONS } from './models/enums';
import { OrderDto, Page } from './models/talabat.models';
import { productSections } from './pages/products/product-fields';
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

  it('toFormData: an array repeats the field once per item; empty sends nothing', () => {
    const data = toFormData({ SubCategoryIds: [3, 7], Other: [] });
    expect(data.getAll('SubCategoryIds')).toEqual(['3', '7']);
    expect(data.has('Other')).toBeFalse();
  });

  it('productSections: follow the main category flags; barcode shown once', () => {
    const flags = {
      hasFoodDetails: false,
      hasRetailDetails: false,
      hasPharmacyDetails: false,
      trackStock: false,
    };
    const keys = (f: typeof flags) => productSections(f).map((s) => s.key);
    const fieldKeys = (f: typeof flags) =>
      productSections(f).flatMap((s) => s.fields.map((x) => x.key));

    expect(keys(flags)).toEqual([]);
    expect(keys({ ...flags, hasFoodDetails: true })).toEqual(['food']);
    expect(keys({ ...flags, hasRetailDetails: true, trackStock: true })).toEqual([
      'retail',
      'stock',
    ]);

    const both = fieldKeys({ ...flags, hasRetailDetails: true, hasPharmacyDetails: true });
    expect(both.filter((k) => k === 'barcode').length).toBe(1);
    expect(fieldKeys({ ...flags, hasPharmacyDetails: true })).toContain('barcode');
    expect(fieldKeys({ ...flags, hasPharmacyDetails: true })).toContain('requiresPrescription');

    const stock = productSections({ ...flags, trackStock: true })[0].fields[0];
    expect(stock.api).toBe('StockQuantity');
    expect(stock.required).toBeTrue();
  });

  it('generateOtpCode: always 6 digits', () => {
    for (let i = 0; i < 50; i++) expect(generateOtpCode()).toMatch(/^\d{6}$/);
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

  it('products: one API for every store (no per-type segments)', () => {
    const api = TestBed.inject(TalabatProductsService);
    const base = `${environment.apiUrl}/api/TalabatVendor`;
    const value = {
      name: 'x',
      description: '',
      category: '',
      price: 10,
      priceBefore: null,
      isAvailable: true,
      image: null,
      extra: { StockQuantity: 0 },
    };

    api.create(4, value).subscribe();
    const create = backend.expectOne(`${base}/stores/4/products`);
    expect(create.request.method).toBe('POST');
    expect((create.request.body as FormData).get('StockQuantity')).toBe('0');
    create.flush({ data: { id: 1 } });

    api.update(9, value).subscribe();
    backend.expectOne((r) => r.method === 'PUT' && r.url === `${base}/products/9`).flush({});
    api.delete(9).subscribe();
    backend.expectOne((r) => r.method === 'DELETE' && r.url === `${base}/products/9`).flush({});
    api.setAvailability(9, false).subscribe();
    const patch = backend.expectOne(`${base}/products/9/availability`);
    expect(patch.request.body).toEqual({ isAvailable: false });
    patch.flush({});
  });

  it('stores: main category on create only; sub categories repeated; details shape', () => {
    const api = TestBed.inject(TalabatStoresService);
    const base = `${environment.apiUrl}/api/TalabatVendor`;
    const value = {
      mainCategoryId: 2,
      subCategoryIds: [5, 6],
      name: 'محل',
      description: '',
      logo: null,
      cover: null,
    };

    api.create(value).subscribe();
    const create = backend.expectOne((r) => r.method === 'POST' && r.url === `${base}/stores`);
    const body = create.request.body as FormData;
    expect(body.get('MainCategoryId')).toBe('2');
    expect(body.getAll('SubCategoryIds')).toEqual(['5', '6']);
    create.flush({ data: { id: 1 } });

    api.update(1, { ...value, subCategoryIds: [] }).subscribe();
    const update = backend.expectOne((r) => r.method === 'PUT' && r.url === `${base}/stores/1`);
    expect((update.request.body as FormData).has('MainCategoryId')).toBeFalse();
    expect((update.request.body as FormData).has('SubCategoryIds')).toBeFalse();
    update.flush({ data: {} });

    let mainName = '';
    api.get(1).subscribe((d) => (mainName = d.mainCategory.nameAr));
    backend
      .expectOne(`${base}/stores/1`)
      .flush({ data: { store: { id: 1 }, mainCategory: { id: 2, nameAr: 'سوبر ماركت' } } });
    expect(mainName).toBe('سوبر ماركت');

    let order: number[] = [];
    api.mainCategories().subscribe((list) => (order = list.map((c) => c.id)));
    backend.expectOne(`${base}/mainCategories`).flush({
      data: [
        { id: 1, nameAr: 'ب', sortOrder: 2, subCategories: [] },
        { id: 2, nameAr: 'أ', sortOrder: 1, subCategories: [] },
      ],
    });
    expect(order).toEqual([2, 1]);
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
