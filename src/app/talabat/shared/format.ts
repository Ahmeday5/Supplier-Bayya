import { Pipe, PipeTransform } from '@angular/core';

// The money pipe is shared with the supplier dashboard.
export { EgpPipe } from '../../shared/pipes/format.pipes';

/**
 * The API sends UTC dates WITHOUT a trailing "Z" ("2025-03-01T14:05:00").
 * Parsing that as-is would treat it as local time, so the "Z" is added first.
 */
export function parseUtc(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}

const CAIRO = 'Africa/Cairo';
const LOCALE = 'ar-EG-u-nu-latn';
const FORMATS = {
  datetime: new Intl.DateTimeFormat(LOCALE, {
    timeZone: CAIRO,
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }),
  date: new Intl.DateTimeFormat(LOCALE, {
    timeZone: CAIRO,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
  time: new Intl.DateTimeFormat(LOCALE, { timeZone: CAIRO, hour: 'numeric', minute: '2-digit' }),
};
const RELATIVE = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });

/** Human "منذ ٥ دقائق" for recent dates, otherwise a date-time. */
export function relativeTime(date: Date, now = Date.now()): string {
  const minutes = Math.round((date.getTime() - now) / 60000);
  if (Math.abs(minutes) < 1) return 'الآن';
  if (Math.abs(minutes) < 60) return RELATIVE.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return RELATIVE.format(hours, 'hour');
  return FORMATS.datetime.format(date);
}

/** `{{ order.createdAt | cairoDate }}` / `| cairoDate: 'date' | 'time' | 'relative'` (Cairo time). */
@Pipe({ name: 'cairoDate', standalone: true })
export class CairoDatePipe implements PipeTransform {
  transform(
    value: string | null | undefined,
    format: 'datetime' | 'date' | 'time' | 'relative' = 'datetime',
  ): string {
    if (!value) return '—';
    const date = parseUtc(value);
    if (Number.isNaN(date.getTime())) return '—';
    return format === 'relative' ? relativeTime(date) : FORMATS[format].format(date);
  }
}

/** Branch delivery pricing (mirrors the server formula). */
export interface FeeRule {
  baseDeliveryFee: number;
  deliveryFeePerKm: number;
  freeDeliveryThreshold?: number | null;
}

/** fee = base + perKm × km (2 decimals); 0 when subtotal ≥ free-delivery threshold. */
export function deliveryFee(rule: FeeRule, distanceKm: number, subtotal = 0): number {
  const threshold = rule.freeDeliveryThreshold;
  if (threshold !== null && threshold !== undefined && threshold > 0 && subtotal >= threshold) {
    return 0;
  }
  const fee = (rule.baseDeliveryFee || 0) + (rule.deliveryFeePerKm || 0) * distanceKm;
  return Math.round(fee * 100) / 100;
}

/** "HH:mm" (24h) → "2:30 م" */
export function formatClock(value: string | null | undefined): string {
  if (!value) return '';
  const [h, m] = value.split(':').map(Number);
  const suffix = h < 12 ? 'ص' : 'م';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}
