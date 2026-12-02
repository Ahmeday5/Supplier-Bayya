import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

interface PaginationItem {
  type: 'page' | 'ellipsis';
  value?: number;
}

/**
 * Builds the visible page list: always the first and last page, a window of
 * `windowSize` pages around the current one, and "..." for the gaps.
 */
export function buildPageItems(
  currentPage: number,
  totalPages: number,
  windowSize: number,
): PaginationItem[] {
  // Few pages → show them all.
  if (totalPages <= 2 * windowSize + 1) {
    return Array.from({ length: totalPages }, (_, i) => ({
      type: 'page' as const,
      value: i + 1,
    }));
  }

  const items: PaginationItem[] = [{ type: 'page', value: 1 }];

  let start = Math.max(2, currentPage - windowSize);
  let end = Math.min(totalPages - 1, currentPage + windowSize);

  // Near the start → extend the window to the right; near the end → to the left.
  if (currentPage <= windowSize + 1) {
    end = 2 * windowSize + 1;
  } else if (currentPage >= totalPages - windowSize) {
    start = totalPages - 2 * windowSize;
  }

  if (start > 2) items.push({ type: 'ellipsis' });
  for (let i = start; i <= end; i++) items.push({ type: 'page', value: i });
  if (end < totalPages - 1) items.push({ type: 'ellipsis' });

  items.push({ type: 'page', value: totalPages });
  return items;
}

/** Above this many pages a "go to page" box is shown. */
const JUMP_THRESHOLD = 7;

/**
 * Pager with range summary ("عرض 11–20 من 135"), optional page-size selector and
 * a "go to page" box for long lists.
 *
 *   <app-pagination [currentPage]="p" [totalPages]="n" [totalItems]="t" [pageSize]="20"
 *     [pageSizeOptions]="[10, 20, 50]" (pageChange)="..." (pageSizeChange)="..." />
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
})
export class PaginationComponent {
  readonly currentPage = input(1);
  readonly totalPages = input(0);
  readonly windowSize = input(1);
  /** Optional: enables the "عرض x–y من z" summary. */
  readonly totalItems = input<number | null>(null);
  readonly pageSize = input<number | null>(null);
  /** Optional: shows a page-size selector. */
  readonly pageSizeOptions = input<number[]>([]);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly pages = computed(() =>
    buildPageItems(this.currentPage(), this.totalPages(), this.windowSize()),
  );

  protected readonly range = computed(() => {
    const total = this.totalItems();
    const size = this.pageSize();
    if (total === null || !size) return null;
    const from = total === 0 ? 0 : (this.currentPage() - 1) * size + 1;
    return { from, to: Math.min(total, this.currentPage() * size), total };
  });

  protected readonly showJump = computed(() => this.totalPages() > JUMP_THRESHOLD);
  /** Hidden entirely when there's nothing to page and no size choice to make. */
  protected readonly visible = computed(
    () =>
      this.totalPages() > 1 || (this.pageSizeOptions().length > 0 && (this.totalItems() ?? 0) > 0),
  );

  protected onPageChange(page: number | undefined): void {
    if (
      typeof page === 'number' &&
      page >= 1 &&
      page <= this.totalPages() &&
      page !== this.currentPage()
    ) {
      this.pageChange.emit(page);
    }
  }

  protected jump(input: HTMLInputElement): void {
    const page = Math.trunc(Number(input.value));
    input.value = '';
    this.onPageChange(Math.min(Math.max(page, 1), this.totalPages()));
  }

  protected changeSize(value: string): void {
    const size = Number(value);
    if (size > 0 && size !== this.pageSize()) this.pageSizeChange.emit(size);
  }
}
