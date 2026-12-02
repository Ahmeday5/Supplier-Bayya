import { OrderStatus } from './models/order.model';

export type OrderAction = 'confirm' | 'cancel' | 'ship' | 'deliver';

export interface OrderActionConfig {
  action: OrderAction;
  label: string;
  icon: string;
  /** Button look. */
  style: 'primary' | 'danger-soft' | 'dark' | 'success';
  question: string;
  note?: string;
  success: string;
  failure: string;
  danger?: boolean;
}

export interface OrderStatusConfig {
  /** Tab / page label. */
  label: string;
  /** Short state shown on the card badge. */
  badgeLabel: string;
  icon: string;
  /** CSS modifier → status color (see orders.component.scss). */
  tone: 'pending' | 'confirmed' | 'shipped' | 'delivered';
  /** One-line explanation under the tabs. */
  hint: string;
  /** What the supplier can do next (order matters: primary first). */
  actions: OrderActionConfig[];
}

const CONFIRM: OrderActionConfig = {
  action: 'confirm',
  label: 'تأكيد الطلب',
  icon: 'fa-check',
  style: 'primary',
  question: 'تأكيد هذا الطلب؟',
  note: 'سيتم إبلاغ العميل وينتقل الطلب إلى «مؤكد».',
  success: 'تم تأكيد الطلب ونُقل إلى «مؤكد»',
  failure: 'فشل تأكيد الطلب',
};

const CANCEL: OrderActionConfig = {
  action: 'cancel',
  label: 'إلغاء',
  icon: 'fa-xmark',
  style: 'danger-soft',
  question: 'إلغاء هذا الطلب؟',
  note: 'لا يمكن التراجع عن الإلغاء.',
  success: 'تم إلغاء الطلب',
  failure: 'فشل إلغاء الطلب',
  danger: true,
};

const SHIP: OrderActionConfig = {
  action: 'ship',
  label: 'تم الشحن',
  icon: 'fa-truck-fast',
  style: 'dark',
  question: 'هل تم شحن هذا الطلب؟',
  note: 'ينتقل الطلب إلى «تم الشحن».',
  success: 'تم تحديث الطلب إلى «تم الشحن»',
  failure: 'فشل تحديث حالة الشحن',
};

const DELIVER: OrderActionConfig = {
  action: 'deliver',
  label: 'تم التوصيل',
  icon: 'fa-house-circle-check',
  style: 'success',
  question: 'هل تم توصيل هذا الطلب؟',
  note: 'ينتقل الطلب إلى «تم التوصيل».',
  success: 'تم تحديث الطلب إلى «تم التوصيل»',
  failure: 'فشل تحديث حالة التوصيل',
};

/** Single source of truth for everything that varies by order status. */
export const ORDER_STATUS_CONFIG: Record<OrderStatus, OrderStatusConfig> = {
  Pending: {
    label: 'قيد الانتظار',
    badgeLabel: 'بانتظار موافقتك',
    icon: 'fa-hourglass-half',
    tone: 'pending',
    hint: 'طلبات جديدة تحتاج تأكيدك أو إلغاءك.',
    actions: [CONFIRM, CANCEL],
  },
  Confirmed: {
    label: 'مؤكد',
    badgeLabel: 'مؤكد',
    icon: 'fa-circle-check',
    tone: 'confirmed',
    hint: 'طلبات أكدتها وجاهزة للتجهيز والشحن.',
    actions: [SHIP],
  },
  Shipped: {
    label: 'تم الشحن',
    badgeLabel: 'في الطريق',
    icon: 'fa-truck-fast',
    tone: 'shipped',
    hint: 'طلبات خرجت للتوصيل.',
    actions: [DELIVER],
  },
  Delivered: {
    label: 'تم التوصيل',
    badgeLabel: 'تم التوصيل',
    icon: 'fa-house-circle-check',
    tone: 'delivered',
    hint: 'طلبات مكتملة — يمكنك عمل مرتجع من تفاصيل الطلب.',
    actions: [],
  },
};

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_CONFIG) as OrderStatus[];

/** Arabic label for any status coming from the API (including ones outside the tabs). */
export function orderStatusLabel(status: string): string {
  if (status in ORDER_STATUS_CONFIG) {
    return ORDER_STATUS_CONFIG[status as OrderStatus].label;
  }
  return status === 'Canceled' ? 'ملغي من المورد' : status;
}

const PAYMENT_LABELS: Record<string, string> = {
  Cash: 'كاش',
  CashOnDelivery: 'كاش عند الاستلام',
  Wallet: 'المحفظة',
  Mixed: 'كاش + محفظة',
  Online: 'دفع إلكتروني',
};

/** Arabic payment method (unknown values are shown as sent). */
export function paymentLabel(method: string | null | undefined): string {
  if (!method) return 'غير محدد';
  return PAYMENT_LABELS[method] ?? method;
}
