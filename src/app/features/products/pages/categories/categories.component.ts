import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApi } from '../../data-access/products-api.service';
import { remoteData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import { SearchInputComponent } from '../../../../shared/ui/search-input/search-input.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';

/** A stable color per category name (same category → same color every time). */
const HUES = [221, 199, 262, 160, 25, 340, 190, 280];
function hueOf(name: string): number {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return HUES[Math.abs(hash) % HUES.length];
}

/** Bayya catalog: pick a category, then add its products to your store. */
@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [
    PageHeroComponent,
    RouterLink,
    RangePipe,
    SearchInputComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss',
})
export class CategoriesComponent {
  private readonly api = inject(ProductsApi);

  protected readonly query = queryState({ q: '' });
  protected readonly categories = remoteData(() => this.api.getAllCategories(), {
    errorMessage: 'حدث خطأ في جلب الفئات',
  });

  protected readonly filtered = computed(() => {
    const q = this.query.value().q.toLowerCase();
    return (this.categories.value()?.data ?? [])
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => ({ name: c.name, hue: hueOf(c.name), letter: c.name.trim().charAt(0) }));
  });
  protected readonly total = computed(() => this.categories.value()?.data?.length ?? 0);
}
