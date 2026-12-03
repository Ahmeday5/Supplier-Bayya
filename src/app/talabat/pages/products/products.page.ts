import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter, finalize, map, switchMap } from 'rxjs';
import { pagedData, remoteData } from '../../../core/data/remote-data';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { EmptyStateComponent } from '../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { PaginationComponent } from '../../../shared/pagination/pagination.component';
import { RangePipe } from '../../../shared/pipes/range.pipe';
import { TalabatProductsService } from '../../data-access/talabat-products.service';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import { ProductDto } from '../../models/talabat.models';
import { EgpPipe } from '../../shared/format';
import { StoreContext } from '../store-workspace/store-context';
import { ProductFormDialogComponent } from './product-form-dialog.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    EgpPipe,
    RangePipe,
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ProductFormDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products.page.html',
  styleUrl: './products.page.scss',
})
export class ProductsPage {
  private readonly api = inject(TalabatProductsService);
  private readonly storesApi = inject(TalabatStoresService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly ctx = inject(StoreContext);

  /** Columns follow the store's main category flags. */
  protected readonly hasStock = computed(() => !!this.ctx.mainCategory()?.trackStock);
  protected readonly hasFood = computed(() => !!this.ctx.mainCategory()?.hasFoodDetails);
  protected readonly columns = computed(() => 5 + +this.hasStock() + +this.hasFood());

  // Filters
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly category = signal('');
  protected readonly availability = signal<'' | 'true' | 'false'>('');
  private readonly term = signal('');

  protected readonly categories = remoteData(() => this.storesApi.categories(this.ctx.storeId()));
  protected readonly products = pagedData((page) =>
    this.api.list(this.ctx.storeId(), {
      page,
      pageSize: PAGE_SIZE,
      search: this.term(),
      category: this.category(),
      isAvailable: this.availability() === '' ? null : this.availability() === 'true',
    }),
  );
  /**
   * Categories for the filter and the form: what the API returns, plus any category
   * already used by the loaded products (so the filter is never empty when products
   * have categories).
   */
  protected readonly categoryOptions = computed(() => {
    const fromApi = this.categories.value() ?? [];
    const fromProducts = this.products.items().map((p) => p.category?.trim() ?? '');
    return [...new Set([...fromApi, ...fromProducts].filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'ar'),
    );
  });
  protected readonly hasFilters = computed(
    () => !!(this.term() || this.category() || this.availability()),
  );

  protected readonly editing = signal<ProductDto | 'new' | null>(null);
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());

  constructor() {
    this.search.valueChanges
      .pipe(
        debounceTime(400),
        map((v) => v.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((term) => {
        this.term.set(term);
        this.products.load(1);
      });
  }

  protected setCategory(value: string): void {
    this.category.set(value);
    this.products.load(1);
  }

  protected setAvailability(value: string): void {
    this.availability.set(value as '' | 'true' | 'false');
    this.products.load(1);
  }

  protected clearFilters(): void {
    this.search.setValue('', { emitEvent: false });
    this.term.set('');
    this.category.set('');
    this.availability.set('');
    this.products.load(1);
  }

  protected isBusy(id: number): boolean {
    return this.busyIds().has(id);
  }

  protected onSaved(): void {
    const wasNew = this.editing() === 'new';
    this.editing.set(null);
    this.products.load(wasNew ? 1 : this.products.page());
    this.categories.reload();
  }

  protected toggleAvailability(product: ProductDto, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const isAvailable = checkbox.checked;
    this.setBusy(product.id, true);
    this.api
      .setAvailability(product.id, isAvailable)
      .pipe(finalize(() => this.setBusy(product.id, false)))
      .subscribe({
        next: () => {
          this.products.updateItems((items) =>
            items.map((p) => (p.id === product.id ? { ...p, isAvailable } : p)),
          );
          this.toast.success(
            isAvailable ? `"${product.name}" متاح الآن` : `تم إيقاف "${product.name}"`,
          );
        },
        error: (err) => {
          checkbox.checked = !isAvailable;
          this.toast.error(err.message);
        },
      });
  }

  protected remove(product: ProductDto): void {
    this.confirmDialog
      .ask({
        title: 'حذف المنتج',
        message: `هل تريد حذف "${product.name}"؟`,
        note: 'الطلبات السابقة تحتفظ باسم وسعر المنتج، فالحذف آمن.',
        confirmText: 'حذف',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.setBusy(product.id, true);
          return this.api.delete(product.id).pipe(finalize(() => this.setBusy(product.id, false)));
        }),
      )
      .subscribe({
        next: (res) => {
          this.toast.success(res.message || 'تم حذف المنتج');
          const lastOnPage = this.products.items().length === 1 && this.products.page() > 1;
          this.products.load(lastOnPage ? this.products.page() - 1 : this.products.page());
        },
        error: (err) => this.toast.error(err.message),
      });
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
