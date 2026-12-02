import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { remoteData } from '../../../core/data/remote-data';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { RangePipe } from '../../../shared/pipes/range.pipe';
import { VendorSession } from '../../core/vendor-session.service';
import { TalabatVendorAuthService } from '../../data-access/talabat-vendor-auth.service';
import { TalabatVendorOrdersService } from '../../data-access/talabat-vendor-orders.service';
import { NewOrdersWatcher } from '../../layout/new-orders-watcher.service';
import { CairoDatePipe, EgpPipe } from '../../shared/format';
import { StoreTypeBadgeComponent } from '../../shared/badges';
import { PageHeroComponent } from '../../../shared/ui/page-hero/page-hero.component';
import { StatCardComponent, StatTone } from '../../../shared/ui/stat-card/stat-card.component';
import { CountUpDirective } from '../../../shared/ui/count-up/count-up.directive';

@Component({
  selector: 'app-vendor-dashboard',
  standalone: true,
  imports: [
    PageHeroComponent,
    StatCardComponent,
    CountUpDirective,
    RouterLink,
    EgpPipe,
    CairoDatePipe,
    RangePipe,
    ErrorStateComponent,
    StoreTypeBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vendor-dashboard.page.html',
  styleUrl: './vendor-dashboard.page.scss',
})
export class VendorDashboardPage {
  private readonly auth = inject(TalabatVendorAuthService);
  private readonly orders = inject(TalabatVendorOrdersService);
  private readonly watcher = inject(NewOrdersWatcher);

  protected readonly vendor = inject(VendorSession).vendor;
  protected readonly stats = remoteData(() => this.auth.getStats());
  protected readonly pending = remoteData(() =>
    this.orders.list({ status: 'Pending', page: 1, pageSize: 5 }),
  );

  protected readonly kpis = computed(() => {
    const s = this.stats.value();
    return [
      {
        label: 'طلبات قيد التنفيذ',
        icon: 'fa-fire-burner',
        value: s?.activeOrders,
        tone: 'orange' as StatTone,
        money: false,
      },
      {
        label: 'طلبات اليوم',
        icon: 'fa-calendar-day',
        value: s?.todayOrders,
        tone: 'blue' as StatTone,
        money: false,
      },
      {
        label: 'إيراد اليوم',
        icon: 'fa-sack-dollar',
        value: s?.todayRevenue,
        tone: 'green' as StatTone,
        money: true,
      },
      {
        label: 'إيراد الشهر',
        icon: 'fa-chart-line',
        value: s?.monthRevenue,
        tone: 'green' as StatTone,
        money: true,
      },
    ];
  });

  protected readonly summary = computed(() => {
    const s = this.stats.value();
    return [
      { label: 'المحلات', icon: 'fa-store', value: s?.storesCount },
      { label: 'الفروع', icon: 'fa-code-branch', value: s?.branchesCount },
      { label: 'المنتجات', icon: 'fa-box-open', value: s?.productsCount },
    ];
  });

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'صباح الخير' : 'مساء الخير';
  });
  protected readonly firstName = computed(() => this.vendor()?.fullName.split(' ')[0] ?? '');

  constructor() {
    // Refresh when the watcher sees the pending list change.
    let first = true;
    effect(() => {
      this.watcher.changes();
      if (first) {
        first = false;
        return;
      }
      untracked(() => {
        this.stats.reload();
        this.pending.reload();
      });
    });
  }
}
