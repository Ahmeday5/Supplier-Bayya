/** Enums are strings on the wire (requests and responses). */

export type StoreType = 'Restaurant' | 'Supermarket' | 'Pharmacy';

export type OrderStatus =
  'Pending' | 'Accepted' | 'Preparing' | 'OutForDelivery' | 'Delivered' | 'Cancelled' | 'Rejected';

export type PaymentMethod = 'CashOnDelivery' | 'Wallet';

type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'dark';

export const STORE_TYPES: Record<StoreType, { label: string; icon: string; tone: Tone }> = {
  Restaurant: { label: 'مطعم', icon: 'fa-utensils', tone: 'warning' },
  Supermarket: { label: 'سوبر ماركت', icon: 'fa-basket-shopping', tone: 'success' },
  Pharmacy: { label: 'صيدلية', icon: 'fa-prescription-bottle-medical', tone: 'info' },
};

export const STORE_TYPE_LIST = Object.keys(STORE_TYPES) as StoreType[];

export const ORDER_STATUSES: Record<OrderStatus, { label: string; icon: string; tone: Tone }> = {
  Pending: { label: 'في انتظار القبول', icon: 'fa-bell', tone: 'danger' },
  Accepted: { label: 'تم القبول', icon: 'fa-circle-check', tone: 'primary' },
  Preparing: { label: 'جاري التجهيز', icon: 'fa-fire-burner', tone: 'warning' },
  OutForDelivery: { label: 'خرج للتوصيل', icon: 'fa-motorcycle', tone: 'info' },
  Delivered: { label: 'تم التوصيل', icon: 'fa-house-circle-check', tone: 'success' },
  Cancelled: { label: 'ألغاه العميل', icon: 'fa-ban', tone: 'dark' },
  Rejected: { label: 'مرفوض', icon: 'fa-circle-xmark', tone: 'dark' },
};

export const PAYMENT_METHODS: Record<PaymentMethod, { label: string; icon: string }> = {
  CashOnDelivery: { label: 'كاش عند الاستلام', icon: 'fa-money-bill-wave' },
  Wallet: { label: 'المحفظة', icon: 'fa-wallet' },
};

/** A button the vendor can press for an order in a given status. */
export interface StatusAction {
  to: OrderStatus;
  label: string;
  icon: string;
  style: 'primary' | 'success' | 'danger-soft' | 'dark';
}

/**
 * Allowed transitions (the server rejects anything else with 400),
 * so only these buttons are ever shown.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, StatusAction[]> = {
  Pending: [
    { to: 'Accepted', label: 'قبول الطلب', icon: 'fa-check', style: 'success' },
    { to: 'Rejected', label: 'رفض', icon: 'fa-xmark', style: 'danger-soft' },
  ],
  Accepted: [
    { to: 'Preparing', label: 'جاري التجهيز', icon: 'fa-fire-burner', style: 'primary' },
    { to: 'OutForDelivery', label: 'خرج للتوصيل', icon: 'fa-motorcycle', style: 'dark' },
  ],
  Preparing: [{ to: 'OutForDelivery', label: 'خرج للتوصيل', icon: 'fa-motorcycle', style: 'dark' }],
  OutForDelivery: [
    { to: 'Delivered', label: 'تم التوصيل', icon: 'fa-house-circle-check', style: 'success' },
  ],
  Delivered: [],
  Cancelled: [],
  Rejected: [],
};

/** Order list tabs → the statuses each tab shows. */
export const ORDER_TABS = [
  { key: 'new', label: 'جديدة', icon: 'fa-bell', statuses: ['Pending'] },
  {
    key: 'active',
    label: 'قيد التنفيذ',
    icon: 'fa-fire-burner',
    statuses: ['Accepted', 'Preparing', 'OutForDelivery'],
  },
  { key: 'done', label: 'مكتملة', icon: 'fa-circle-check', statuses: ['Delivered'] },
  { key: 'closed', label: 'ملغاة / مرفوضة', icon: 'fa-ban', statuses: ['Cancelled', 'Rejected'] },
] as const satisfies readonly {
  key: string;
  label: string;
  icon: string;
  statuses: readonly OrderStatus[];
}[];

export type OrderTabKey = (typeof ORDER_TABS)[number]['key'];
