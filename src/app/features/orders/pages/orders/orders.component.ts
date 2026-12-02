import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, filter, finalize, forkJoin, map, of, switchMap, timer } from 'rxjs';
import { OrdersApi } from '../../data-access/orders-api.service';
import { OrderStatus } from '../../models/order.model';
import { remoteData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';
import { SearchInputComponent } from '../../../../shared/ui/search-input/search-input.component';
import { CountUpDirective } from '../../../../shared/ui/count-up/count-up.directive';
import { EgpPipe } from '../../../../shared/pipes/format.pipes';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import {
  ORDER_STATUS_CONFIG,
  ORDER_STATUSES,
  OrderAction,
  OrderActionConfig,
  paymentLabel,
} from '../../order-status.config';
import { filterOrders, ORDER_SORTS, OrderSort } from '../../orders-filter';
import { OrderCardComponent } from './order-card.component';

const PAGE_SIZES = [12, 24, 48];
/** Must match the `.ui-leaving` animation length. */
const LEAVE_MS = 480;

const DEFAULTS = {
  status: 'Pending' as OrderStatus,
  q: '',
  pay: '',
  from: '',
  to: '',
  min: 0,
  max: 0,
  sort: '' as OrderSort,
  page: 1,
  size: 12,
};

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeroComponent,
    SearchInputComponent,
    CountUpDirective,
    EgpPipe,
    RangePipe,
    OrderCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
})
export class OrdersComponent {
  private readonly api = inject(OrdersApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly statuses = ORDER_STATUSES;
  protected readonly STATUS = ORDER_STATUS_CONFIG;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly sorts = ORDER_SORTS;
  protected readonly paymentLabel = paymentLabel;

  /** Tab, filters, sort and paging — all in the URL. */
  protected readonly query = queryState(DEFAULTS, {
    allowed: {
      status: ORDER_STATUSES,
      size: PAGE_SIZES,
      sort: ORDER_SORTS.map((s) => s.value),
    },
  });
  protected readonly status = computed(() => this.query.value().status);
  protected readonly current = computed(() => ORDER_STATUS_CONFIG[this.status()]);

  /** Every order of the current tab; filtering/sorting/paging happen locally. */
  protected readonly orders = remoteData(() => this.api.getAllOrdersByStatus(this.status()), {
    immediate: false,
  });
  private readonly all = computed(() => this.orders.value()?.items ?? []);

  protected readonly filtered = computed(() => filterOrders(this.all(), this.query.value()));
  protected readonly totalPages = computed(() =>
    Math.ceil(this.filtered().length / this.query.value().size),
  );
  protected readonly page = computed(() =>
    Math.min(this.query.value().page, Math.max(1, this.totalPages())),
  );
  protected readonly visible = computed(() => {
    const size = this.query.value().size;
    return this.filtered().slice((this.page() - 1) * size, this.page() * size);
  });
  protected readonly filteredTotal = computed(() =>
    this.filtered().reduce((sum, o) => sum + o.totalAmount, 0),
  );

  /** Payment methods present in this tab (for the filter select). */
  protected readonly paymentOptions = computed(() =>
    [
      ...new Set(
        this.all()
          .map((o) => o.paymentMethod)
          .filter(Boolean),
      ),
    ].sort(),
  );

  /** Active filters as removable chips. */
  protected readonly chips = computed(() => {
    const f = this.query.value();
    const chips: { key: keyof typeof DEFAULTS; label: string }[] = [];
    if (f.q) chips.push({ key: 'q', label: `بحث: ${f.q}` });
    if (f.pay) chips.push({ key: 'pay', label: `الدفع: ${paymentLabel(f.pay)}` });
    if (f.from) chips.push({ key: 'from', label: `من ${f.from}` });
    if (f.to) chips.push({ key: 'to', label: `حتى ${f.to}` });
    if (f.min) chips.push({ key: 'min', label: `≥ ${f.min} ج.م` });
    if (f.max) chips.push({ key: 'max', label: `≤ ${f.max} ج.م` });
    if (f.sort) {
      chips.push({ key: 'sort', label: ORDER_SORTS.find((s) => s.value === f.sort)!.label });
    }
    return chips;
  });

  /** Order count per tab (pageSize=1 requests, only `totalItems` is used). */
  protected readonly counts = remoteData(() =>
    forkJoin(
      ORDER_STATUSES.map((s) =>
        this.api.getSupplierOrdersByStatus(s, 1, 1).pipe(
          map((res) => [s, res.totalItems] as const),
          catchError(() => of([s, null] as const)),
        ),
      ),
    ).pipe(map((pairs) => Object.fromEntries(pairs) as Record<OrderStatus, number | null>)),
  );

  protected readonly busy = signal<Partial<Record<number, OrderAction>>>({});
  protected readonly leaving = signal<ReadonlySet<number>>(new Set());
  protected readonly filtersOpen = signal(false);

  constructor() {
    // New tab → drop the old cards (skeleton) and load that tab's orders.
    effect(() => {
      this.status();
      untracked(() => {
        this.orders.set(undefined);
        this.orders.reload();
      });
    });
  }

  protected selectStatus(status: OrderStatus): void {
    if (status !== this.status()) this.query.set({ status, page: 1 });
  }

  protected setFilter(patch: Partial<typeof DEFAULTS>): void {
    this.query.set({ ...patch, page: 1 });
  }

  protected numberOrZero(value: string): number {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  protected removeChip(key: keyof typeof DEFAULTS): void {
    this.setFilter({ [key]: DEFAULTS[key] } as Partial<typeof DEFAULTS>);
  }

  protected clearFilters(): void {
    this.query.set({ q: '', pay: '', from: '', to: '', min: 0, max: 0, sort: '', page: 1 });
  }

  protected refresh(): void {
    this.orders.reload();
    this.counts.reload();
  }

  protected run(orderId: number, def: OrderActionConfig): void {
    this.confirmDialog
      .ask({ message: def.question, note: def.note, confirmText: def.label, danger: def.danger })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.setBusy(orderId, def.action);
          return this.request(orderId, def.action).pipe(
            finalize(() => this.setBusy(orderId, undefined)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(def.success);
          this.removeAfterAction(orderId);
        },
        error: (err) => this.toast.error(err?.message || def.failure),
      });
  }

  /**
   * The order now belongs to another tab: animate the card out, drop it locally,
   * then refresh quietly in the background (no skeleton, no page jump).
   */
  private removeAfterAction(orderId: number): void {
    this.leaving.update((set) => new Set(set).add(orderId));
    timer(LEAVE_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.orders.update(
          (res) => res && { ...res, items: res.items.filter((o) => o.id !== orderId) },
        );
        this.leaving.update((set) => {
          const next = new Set(set);
          next.delete(orderId);
          return next;
        });
        this.orders.reload();
        this.counts.reload();
      });
  }

  private request(orderId: number, action: OrderAction) {
    switch (action) {
      case 'confirm':
        return this.api.confirmOrCancelOrder(orderId, true);
      case 'cancel':
        return this.api.confirmOrCancelOrder(orderId, false);
      case 'ship':
        return this.api.markAsShipped(orderId);
      case 'deliver':
        return this.api.markAsDelivered(orderId);
    }
  }

  private setBusy(orderId: number, action: OrderAction | undefined): void {
    this.busy.update((busy) => {
      const next = { ...busy };
      if (action) next[orderId] = action;
      else delete next[orderId];
      return next;
    });
  }
}
