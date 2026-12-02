import { parseApiDay } from '../../shared/pipes/format.pipes';
import { Order } from './models/order.model';

/** Client-side filters of the orders page (all kept in the URL). */
export interface OrderFilters {
  /** Buyer name / phone, store, order #, or a product name. */
  q: string;
  /** Payment method as sent by the API ('' = any). */
  pay: string;
  /** Delivery date range, "yyyy-mm-dd" ('' = open). */
  from: string;
  to: string;
  /** Total amount range (0 = open). */
  min: number;
  max: number;
  sort: OrderSort;
}

export type OrderSort = '' | 'date-desc' | 'date-asc' | 'total-desc' | 'total-asc';

export const ORDER_SORTS: { value: OrderSort; label: string }[] = [
  { value: '', label: 'الترتيب الافتراضي' },
  { value: 'date-asc', label: 'الأقرب توصيلاً' },
  { value: 'date-desc', label: 'الأبعد توصيلاً' },
  { value: 'total-desc', label: 'الأعلى قيمة' },
  { value: 'total-asc', label: 'الأقل قيمة' },
];

/** "yyyy-mm-dd" of an API date (any format), or '' when unknown. */
export function dayKey(value: string | null | undefined): string {
  return parseApiDay(value)?.toISOString().slice(0, 10) ?? '';
}

const normalize = (text: string) =>
  text.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

function matchesQuery(order: Order, q: string): boolean {
  if (!q) return true;
  const needle = normalize(q.replace(/^#/, ''));
  const haystack = [
    String(order.id),
    order.buyerName,
    order.buyerPhone,
    order.propertyName,
    order.propertyLocation,
    order.propertyAddress,
    ...order.items.map((i) => i.productName),
  ]
    .filter(Boolean)
    .map((v) => normalize(String(v)));
  return haystack.some((v) => v.includes(needle));
}

export function filterOrders(orders: readonly Order[], f: OrderFilters): Order[] {
  const result = orders.filter((o) => {
    if (!matchesQuery(o, f.q)) return false;
    if (f.pay && o.paymentMethod !== f.pay) return false;
    if (f.min && o.totalAmount < f.min) return false;
    if (f.max && o.totalAmount > f.max) return false;
    if (f.from || f.to) {
      const day = dayKey(o.deliveryDate);
      if (!day) return false;
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;
    }
    return true;
  });

  switch (f.sort) {
    case 'date-asc':
      return result.sort((a, b) => dayKey(a.deliveryDate).localeCompare(dayKey(b.deliveryDate)));
    case 'date-desc':
      return result.sort((a, b) => dayKey(b.deliveryDate).localeCompare(dayKey(a.deliveryDate)));
    case 'total-desc':
      return result.sort((a, b) => b.totalAmount - a.totalAmount);
    case 'total-asc':
      return result.sort((a, b) => a.totalAmount - b.totalAmount);
    default:
      return result;
  }
}
