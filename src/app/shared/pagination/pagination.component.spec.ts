import { TestBed } from '@angular/core/testing';
import { buildPageItems, PaginationComponent } from './pagination.component';

/** Renders the items as a compact string, e.g. "1 … 4 5 6 … 10". */
const view = (current: number, total: number, windowSize = 1) =>
  buildPageItems(current, total, windowSize)
    .map((i) => (i.type === 'ellipsis' ? '…' : i.value))
    .join(' ');

describe('buildPageItems', () => {
  it('shows every page when there are few', () => {
    expect(view(1, 3)).toBe('1 2 3');
    expect(view(1, 0)).toBe('');
  });

  it('shows a window around the current page with ellipses', () => {
    expect(view(5, 10)).toBe('1 … 4 5 6 … 10');
  });

  it('extends the window near the edges instead of showing "…" next to page 1/last', () => {
    expect(view(1, 10)).toBe('1 2 3 … 10');
    expect(view(10, 10)).toBe('1 … 8 9 10');
  });

  it('never repeats a page (unique keys for @for track)', () => {
    for (let current = 1; current <= 12; current++) {
      const pages = buildPageItems(current, 12, 2).filter((i) => i.type === 'page');
      const values = pages.map((p) => p.value);
      expect(new Set(values).size).withContext(`page ${current}`).toBe(values.length);
    }
  });
});

describe('PaginationComponent', () => {
  it('emits pageChange only for a valid, different page', () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('currentPage', 2);
    fixture.componentRef.setInput('totalPages', 5);
    fixture.detectChanges();

    const emitted: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => emitted.push(p));

    const select = (page: number | undefined) =>
      (
        fixture.componentInstance as unknown as { onPageChange(p: number | undefined): void }
      ).onPageChange(page);
    select(2); // current
    select(0); // out of range
    select(6); // out of range
    select(undefined); // ellipsis
    select(3);

    expect(emitted).toEqual([3]);
  });
});
