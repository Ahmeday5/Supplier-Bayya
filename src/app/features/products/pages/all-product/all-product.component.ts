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
import { RouterLink } from '@angular/router';
import { filter, finalize, switchMap, tap, timer } from 'rxjs';
import { ProductsApi } from '../../data-access/products-api.service';
import { Product, ProductFilterType } from '../../models/product.model';
import {
  discountOf,
  filterProducts,
  PRODUCT_SORTS,
  ProductSort,
  STOCK_FILTERS,
  StockLevel,
  stockLevel,
} from '../../products-filter';
import { remoteData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { SearchInputComponent } from '../../../../shared/ui/search-input/search-input.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';
import { EgpPipe } from '../../../../shared/pipes/format.pipes';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import {
  ProductDialogMode,
  ProductFormDialogComponent,
} from '../../ui/product-form-dialog.component';

const PAGE_SIZE = 12;
const LEAVE_MS = 480;

const TABS: { value: ProductFilterType; label: string; icon: string; empty: string }[] = [
  { value: 'offers', label: 'العروض', icon: 'fa-fire', empty: 'لا توجد منتجات عليها عروض' },
  { value: 'published', label: 'منشورة', icon: 'fa-globe', empty: 'لا توجد منتجات منشورة' },
  {
    value: 'unpublished',
    label: 'مسودات',
    icon: 'fa-eye-slash',
    empty: 'لا توجد منتجات غير منشورة',
  },
  { value: 'unavailable', label: 'غير متوفرة', icon: 'fa-box-open', empty: 'كل منتجاتك متوفرة 👌' },
];

const DEFAULTS = {
  tab: 'offers' as ProductFilterType,
  q: '',
  stock: '' as '' | StockLevel,
  min: 0,
  max: 0,
  sort: '' as ProductSort,
  view: 'grid' as 'grid' | 'table',
  page: 1,
};

/** The supplier's own products (the API returns whole lists → filtered and paged locally). */
@Component({
  selector: 'app-all-product',
  standalone: true,
  imports: [
    RouterLink,
    EgpPipe,
    RangePipe,
    PaginationComponent,
    SearchInputComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeroComponent,
    ProductFormDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './all-product.component.html',
  styleUrl: './all-product.component.scss',
})
export class AllProductComponent {
  private readonly api = inject(ProductsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly tabs = TABS;
  protected readonly sorts = PRODUCT_SORTS;
  protected readonly stockFilters = STOCK_FILTERS;
  protected readonly stockLevel = stockLevel;
  protected readonly discount = discountOf;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly query = queryState(DEFAULTS, {
    allowed: {
      tab: TABS.map((t) => t.value),
      stock: STOCK_FILTERS.map((s) => s.value),
      sort: PRODUCT_SORTS.map((s) => s.value),
      view: ['grid', 'table'],
    },
  });
  protected readonly currentTab = computed(
    () => TABS.find((t) => t.value === this.query.value().tab) ?? TABS[0],
  );

  protected readonly products = remoteData(
    () => this.api.getSupplierProducts(this.query.value().tab, this.query.value().q),
    { immediate: false },
  );
  private readonly all = computed(() => this.products.value()?.data ?? []);
  private readonly filtered = computed(() => filterProducts(this.all(), this.query.value()));

  protected readonly total = computed(() => this.filtered().length);
  protected readonly totalPages = computed(() => Math.ceil(this.total() / PAGE_SIZE));
  protected readonly page = computed(() =>
    Math.min(this.query.value().page, Math.max(1, this.totalPages())),
  );
  protected readonly visible = computed(() =>
    this.filtered().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE),
  );
  protected readonly hasLocalFilters = computed(() => {
    const f = this.query.value();
    return !!(f.stock || f.min || f.max || f.sort);
  });

  protected readonly dialog = signal<ProductDialogMode | null>(null);
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());
  protected readonly leaving = signal<ReadonlySet<number>>(new Set());

  constructor() {
    // Reload only when the tab or the server search changes (the rest is local).
    let shown = '';
    effect(() => {
      const { tab, q } = this.query.value();
      untracked(() => {
        const key = `${tab}|${q}`;
        if (key === shown) return;
        if (!shown.startsWith(`${tab}|`)) this.products.set(undefined); // new tab → skeleton
        shown = key;
        this.products.reload();
      });
    });
  }

  protected setFilter(patch: Partial<typeof DEFAULTS>): void {
    this.query.set({ ...patch, page: 1 });
  }

  protected numberOrZero(value: string): number {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  protected clearLocalFilters(): void {
    this.query.set({ stock: '', min: 0, max: 0, sort: '', page: 1 });
  }

  protected isBusy(id: number): boolean {
    return this.busyIds().has(id);
  }

  protected edit(product: Product): void {
    this.dialog.set({ kind: 'edit', product });
  }

  protected onSaved(): void {
    this.dialog.set(null);
    this.products.reload(); // quiet refresh: the list stays visible
  }

  /** Publish / hide — always confirmed, the switch reverts if cancelled or failed. */
  protected togglePublish(product: Product, input: HTMLInputElement): void {
    const willPublish = product.status !== 'Active';
    this.confirmDialog
      .ask({
        title: willPublish ? 'نشر المنتج' : 'إخفاء المنتج',
        message: willPublish
          ? `نشر "${product.productName}" ليظهر للعملاء؟`
          : `إخفاء "${product.productName}" من العملاء؟`,
        note: willPublish
          ? 'سيظهر في المتجر فورًا ويمكن طلبه.'
          : 'سيبقى محفوظًا في «المسودات» ويمكنك نشره في أي وقت.',
        confirmText: willPublish ? 'نشر' : 'إخفاء',
        danger: !willPublish,
      })
      .pipe(
        tap((ok) => {
          if (!ok) input.checked = !willPublish;
        }),
        filter(Boolean),
        switchMap(() => {
          this.setBusy(product.id, true);
          return this.api
            .toggleProductStatus(product.id)
            .pipe(finalize(() => this.setBusy(product.id, false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(willPublish ? 'تم نشر المنتج' : 'تم إخفاء المنتج من العملاء');
          const tab = this.query.value().tab;
          // In the published/unpublished tabs the product now belongs to the other tab.
          if (tab === 'published' || tab === 'unpublished') {
            this.removeLocally(product.id);
          } else {
            this.patchLocally(product.id, { status: willPublish ? 'Active' : 'NotActive' });
          }
        },
        error: (err) => {
          input.checked = !willPublish;
          this.toast.error(err.message || 'فشل تغيير حالة النشر');
        },
      });
  }

  protected remove(product: Product): void {
    this.confirmDialog
      .ask({
        title: 'حذف المنتج',
        message: `حذف "${product.productName}" من منتجاتك؟`,
        note: 'لن يظهر للعملاء بعد الحذف. المنتجات المستخدمة في طلبات لا يمكن حذفها.',
        confirmText: 'حذف',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.setBusy(product.id, true);
          return this.api
            .deleteSupplierProduct(product.id)
            .pipe(finalize(() => this.setBusy(product.id, false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success('تم حذف المنتج');
          this.removeLocally(product.id);
        },
        error: (err) => this.toast.error(err.message || 'فشل حذف المنتج'),
      });
  }

  /** Animate the item out, drop it, then refresh quietly. */
  private removeLocally(id: number): void {
    this.leaving.update((set) => new Set(set).add(id));
    timer(LEAVE_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.products.update((res) => res && { ...res, data: res.data.filter((p) => p.id !== id) });
        this.leaving.update((set) => {
          const next = new Set(set);
          next.delete(id);
          return next;
        });
        this.products.reload();
      });
  }

  private patchLocally(id: number, changes: Partial<Product>): void {
    this.products.update(
      (res) =>
        res && { ...res, data: res.data.map((p) => (p.id === id ? { ...p, ...changes } : p)) },
    );
  }

  private setBusy(id: number, on: boolean): void {
    this.busyIds.update((set) => {
      const next = new Set(set);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}
