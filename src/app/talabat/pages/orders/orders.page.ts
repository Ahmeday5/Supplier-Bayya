import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { pagedData, remoteData } from '../../../core/data/remote-data';
import { EmptyStateComponent } from '../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { RangePipe } from '../../../shared/pipes/range.pipe';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import { TalabatVendorOrdersService } from '../../data-access/talabat-vendor-orders.service';
import { NewOrdersWatcher, ORDERS_POLL_MS } from '../../layout/new-orders-watcher.service';
import {
  ORDER_STATUSES,
  ORDER_TABS,
  OrderStatus,
  OrderTabKey,
  PAYMENT_METHODS,
} from '../../models/enums';
import { OrderDto } from '../../models/talabat.models';
import { OrderStatusBadgeComponent } from '../../shared/badges';
import { CairoDatePipe, EgpPipe } from '../../shared/format';
import { OrderActionsComponent } from './order-actions.component';
import { PageHeroComponent } from '../../../shared/ui/page-hero/page-hero.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-vendor-orders',
  standalone: true,
  imports: [
    PageHeroComponent,
    RouterLink,
    EgpPipe,
    CairoDatePipe,
    RangePipe,
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    OrderStatusBadgeComponent,
    OrderActionsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.scss',
})
export class VendorOrdersPage {
  private readonly api = inject(TalabatVendorOrdersService);
  private readonly storesApi = inject(TalabatStoresService);
  private readonly router = inject(Router);
  protected readonly watcher = inject(NewOrdersWatcher);

  /** ?tab=new|active|done|closed */
  readonly tab = input<string>();
  /** ?storeId= */
  readonly storeId = input<string>();

  protected readonly tabs = ORDER_TABS;
  protected readonly STATUS = ORDER_STATUSES;
  protected readonly PAYMENT = PAYMENT_METHODS;

  protected readonly activeTab = computed<OrderTabKey>(
    () => ORDER_TABS.find((t) => t.key === this.tab())?.key ?? 'new',
  );
  private readonly tabDef = computed(() => ORDER_TABS.find((t) => t.key === this.activeTab())!);
  /** Narrow a multi-status tab to one status ('' = all of the tab). */
  protected readonly subStatus = signal<OrderStatus | ''>('');
  protected readonly subStatuses = computed(() => this.tabDef().statuses as readonly OrderStatus[]);
  protected readonly store = computed(() => Number(this.storeId()) || null);

  protected readonly stores = remoteData(() => this.storesApi.list());
  protected readonly orders = pagedData(
    (page) => {
      const sub = this.subStatus();
      return this.api.listByStatuses(sub ? [sub] : this.subStatuses(), {
        page,
        pageSize: PAGE_SIZE,
        storeId: this.store(),
      });
    },
    { immediate: false },
  );
  protected readonly lastUpdated = signal<Date | null>(null);

  constructor() {
    // (Re)load when the tab or store filter changes.
    effect(() => {
      this.activeTab();
      this.store();
      untracked(() => {
        this.subStatus.set('');
        this.orders.load(1);
      });
    });

    // Live list: refresh when the watcher sees new orders, and on a timer.
    let first = true;
    effect(() => {
      this.watcher.changes();
      if (first) {
        first = false;
        return;
      }
      untracked(() => this.orders.reload());
    });
    interval(ORDERS_POLL_MS)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (!document.hidden) this.orders.reload();
      });

    effect(() => {
      if (!this.orders.loading()) untracked(() => this.lastUpdated.set(new Date()));
    });
  }

  protected selectTab(key: OrderTabKey): void {
    this.router.navigate([], { queryParams: { tab: key }, queryParamsHandling: 'merge' });
  }

  protected selectStore(value: string): void {
    this.router.navigate([], {
      queryParams: { storeId: value || null },
      queryParamsHandling: 'merge',
    });
  }

  protected selectSubStatus(status: OrderStatus | ''): void {
    this.subStatus.set(status);
    this.orders.load(1);
  }

  protected itemsSummary(order: OrderDto): string {
    const names = order.items.slice(0, 2).map((i) => `${i.quantity}× ${i.productName}`);
    const more = order.items.length - names.length;
    return names.join('، ') + (more > 0 ? ` و${more} أخرى` : '');
  }

  protected onChanged(order: OrderDto, status: OrderStatus): void {
    this.orders.updateItems((items) =>
      items.map((o) => (o.id === order.id ? { ...o, status } : o)),
    );
    this.watcher.refresh();
  }
}
