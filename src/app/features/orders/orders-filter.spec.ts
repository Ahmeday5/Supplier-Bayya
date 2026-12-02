import { Order } from './models/order.model';
import { dayKey, filterOrders, OrderFilters } from './orders-filter';

const order = (id: number, patch: Partial<Order> = {}): Order => ({
  id,
  buyerName: 'أحمد',
  buyerPhone: '0100',
  propertyName: 'سوبر ماركت النور',
  propertyAddress: '',
  propertyLocation: 'المعادي',
  totalAmount: 100,
  deliveryDate: '18-02-2026',
  status: 'Pending',
  paymentMethod: 'Cash',
  walletPaymentAmount: 0,
  buyerDeviceToken: '',
  items: [
    { id: 1, supplierProductId: 1, productName: 'لبن', quantity: 1, unitPrice: 1, lineTotal: 1 },
  ],
  ...patch,
});

const NONE: OrderFilters = { q: '', pay: '', from: '', to: '', min: 0, max: 0, sort: '' };

describe('filterOrders', () => {
  const list = [
    order(1, { totalAmount: 50, deliveryDate: '10-02-2026', buyerName: 'محمود' }),
    order(2, { totalAmount: 300, deliveryDate: '2026-02-20T00:00:00', paymentMethod: 'Wallet' }),
    order(3, { totalAmount: 120, deliveryDate: '15/02/2026' }),
  ];

  it('reads every date format the API uses', () => {
    expect(dayKey('10-02-2026')).toBe('2026-02-10');
    expect(dayKey('2026-02-20T00:00:00')).toBe('2026-02-20');
    expect(dayKey('15/02/2026')).toBe('2026-02-15');
    expect(dayKey('')).toBe('');
  });

  it('searches buyer, order number and product names (Arabic-insensitive)', () => {
    expect(filterOrders(list, { ...NONE, q: 'محمود' }).map((o) => o.id)).toEqual([1]);
    expect(filterOrders(list, { ...NONE, q: '#2' }).map((o) => o.id)).toEqual([2]);
    expect(filterOrders(list, { ...NONE, q: 'لبن' }).length).toBe(3);
    // ة ≈ ه and أ ≈ ا, so spelling variants still match
    expect(filterOrders([order(9, { buyerName: 'فاطمة' })], { ...NONE, q: 'فاطمه' }).length).toBe(
      1,
    );
    expect(filterOrders([order(9, { buyerName: 'أحمد' })], { ...NONE, q: 'احمد' }).length).toBe(1);
  });

  it('filters by payment, date range and amount', () => {
    expect(filterOrders(list, { ...NONE, pay: 'Wallet' }).map((o) => o.id)).toEqual([2]);
    expect(
      filterOrders(list, { ...NONE, from: '2026-02-12', to: '2026-02-18' }).map((o) => o.id),
    ).toEqual([3]);
    expect(filterOrders(list, { ...NONE, min: 100, max: 200 }).map((o) => o.id)).toEqual([3]);
  });

  it('sorts by delivery date and total', () => {
    expect(filterOrders(list, { ...NONE, sort: 'date-asc' }).map((o) => o.id)).toEqual([1, 3, 2]);
    expect(filterOrders(list, { ...NONE, sort: 'total-desc' }).map((o) => o.id)).toEqual([2, 3, 1]);
  });

  it('never mutates the input list', () => {
    const copy = [...list];
    filterOrders(list, { ...NONE, sort: 'total-asc' });
    expect(list).toEqual(copy);
  });
});
