import { ArDatePipe, EgpPipe } from './format.pipes';
import { RangePipe } from './range.pipe';

describe('shared pipes', () => {
  it('range: produces 0..n-1 and never a negative length', () => {
    const pipe = new RangePipe();
    expect(pipe.transform(3)).toEqual([0, 1, 2]);
    expect(pipe.transform(-1)).toEqual([]);
  });

  it('egp: 2 decimals, thousands separator, dash for empty values', () => {
    const pipe = new EgpPipe();
    expect(pipe.transform(1234.5)).toBe('1,234.50 ج.م');
    expect(pipe.transform(0)).toBe('0.00 ج.م');
    expect(pipe.transform(null)).toBe('—');
  });

  it('arDate: uses the date part only, never shifted by the timezone', () => {
    const pipe = new ArDatePipe();
    // 23:30 UTC would be the next day in Cairo with a timezone-aware formatter.
    expect(pipe.transform('2026-01-31T23:30:00Z')).toContain('31');
    expect(pipe.transform('2026-01-31T23:30:00Z')).toContain('2026');
    expect(pipe.transform(undefined)).toBe('غير محدد');
    expect(pipe.transform('', '-')).toBe('-');
    // Unknown formats are shown as sent instead of being hidden.
    expect(pipe.transform('not-a-date')).toBe('not-a-date');
    expect(pipe.transform('0001-01-01T00:00:00')).toBe('غير محدد');
  });

  it('arDate: understands the day-first format used by the supplier API', () => {
    const pipe = new ArDatePipe();
    const dayFirst = pipe.transform('18-02-2026');
    expect(dayFirst).toContain('18');
    expect(dayFirst).toContain('2026');
    expect(pipe.transform('18/02/2026 10:30')).toBe(dayFirst);
    expect(pipe.transform('2026-02-18')).toBe(dayFirst);
  });
});
