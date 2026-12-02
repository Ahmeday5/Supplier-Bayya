import { Pipe, PipeTransform } from '@angular/core';

const MONEY = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** `{{ 123.5 | egp }}` → "123.50 ج.م" */
@Pipe({ name: 'egp', standalone: true })
export class EgpPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined || Number.isNaN(value)
      ? '—'
      : `${MONEY.format(value)} ج.م`;
  }
}

const DAY = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Reads the calendar day of an API date, whatever format the endpoint uses:
 *   "2026-02-18", "2026-02-18T10:30:00(Z)"  (ISO)
 *   "18-02-2026", "18/02/2026", "18-02-2026 10:30"  (day first — used by the supplier API)
 * Returns a UTC-midnight Date (so formatting never shifts the day), or null.
 * .NET's empty date (year 0001) counts as "no date".
 */
export function parseApiDay(value: string | null | undefined): Date | null {
  const text = value?.trim();
  if (!text) return null;

  let y: number;
  let m: number;
  let d: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  const dayFirst = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(text);
  if (iso) {
    [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else if (dayFirst) {
    [d, m, y] = [Number(dayFirst[1]), Number(dayFirst[2]), Number(dayFirst[3])];
  } else {
    const parsed = new Date(text);
    if (Number.isNaN(parsed.getTime())) return null;
    [y, m, d] = [parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate()];
  }

  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * `{{ order.deliveryDate | arDate }}` → "18 فبر 2026".
 * Formats the calendar day only (in UTC), so it is never shifted by the timezone.
 * An unknown format is shown as sent rather than hidden.
 */
@Pipe({ name: 'arDate', standalone: true })
export class ArDatePipe implements PipeTransform {
  transform(value: string | null | undefined, fallback = 'غير محدد'): string {
    if (!value?.trim()) return fallback;
    const day = parseApiDay(value);
    if (day) return DAY.format(day);
    return value.startsWith('0001') ? fallback : value;
  }
}
