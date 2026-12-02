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
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ProductsApi } from '../../data-access/products-api.service';
import { allProducts } from '../../models/product.model';
import { pagedData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { SearchInputComponent } from '../../../../shared/ui/search-input/search-input.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import {
  ProductDialogMode,
  ProductFormDialogComponent,
} from '../../ui/product-form-dialog.component';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';

const PAGE_SIZES = [12, 24, 48];
const MIN_SEARCH_LENGTH = 2;

/** Catalog products of one category; the supplier picks products to add to their store. */
@Component({
  selector: 'app-products-category',
  standalone: true,
  imports: [
    PageHeroComponent,
    RouterLink,
    RangePipe,
    PaginationComponent,
    SearchInputComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ProductFormDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products-category.component.html',
  styleUrl: './products-category.component.scss',
})
export class ProductsCategoryComponent {
  private readonly api = inject(ProductsApi);

  /** Route param (/products/categories/:categoryName), bound by withComponentInputBinding(). */
  readonly categoryName = input('');

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly query = queryState(
    { q: '', page: 1, size: 12 },
    { allowed: { size: PAGE_SIZES } },
  );
  /** Too-short terms are ignored (the API needs at least 2 letters). */
  protected readonly term = computed(() => {
    const q = this.query.value().q;
    return q.length >= MIN_SEARCH_LENGTH ? q : '';
  });
  protected readonly tooShort = computed(() => {
    const q = this.query.value().q;
    return q.length > 0 && q.length < MIN_SEARCH_LENGTH;
  });

  protected readonly products = pagedData(
    (page) => {
      const size = this.query.value().size;
      const term = this.term();
      // Note: the API's name search covers the WHOLE catalog, not just this category.
      const request = term
        ? this.api.getProductsByName(term, page, size)
        : this.api.getAllProducts(page, size, this.categoryName());
      return request.pipe(map((res) => res.data));
    },
    { immediate: false },
  );

  protected readonly adding = signal<ProductDialogMode | null>(null);
  /** Products added during this visit → "في منتجاتك" on their card. */
  protected readonly added = signal<ReadonlySet<number>>(new Set());
  private pendingId: number | null = null;

  constructor() {
    let shown = '';
    effect(() => {
      const { page, size } = this.query.value();
      const term = this.term();
      const category = this.categoryName();
      untracked(() => {
        const key = `${category}|${term}|${size}`;
        if (key !== shown) this.products.updateItems(() => []); // new list → skeleton
        shown = key;
        this.products.load(page);
      });
    });
  }

  protected add(product: allProducts): void {
    this.pendingId = product.id;
    this.adding.set({ kind: 'add', product });
  }

  protected onAdded(): void {
    const id = this.pendingId;
    if (id !== null) this.added.update((set) => new Set(set).add(id));
    this.adding.set(null);
  }
}
