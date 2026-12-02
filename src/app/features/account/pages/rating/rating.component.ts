import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { map, switchMap } from 'rxjs';
import { AccountApi } from '../../data-access/account-api.service';
import { remoteData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { ArDatePipe } from '../../../../shared/pipes/format.pipes';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';

const PAGE_SIZE = 10;
const STARS = [5, 4, 3, 2, 1];

/**
 * The logged-in supplier's ratings.
 * The supplier id comes from GetMyProfile (`id`) — previously it was hard-coded to 1,
 * which showed every supplier the ratings of supplier #1.
 */
@Component({
  selector: 'app-rating',
  standalone: true,
  imports: [
    PageHeroComponent,
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ArDatePipe,
    RangePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rating.component.html',
  styleUrl: './rating.component.scss',
})
export class RatingComponent {
  private readonly api = inject(AccountApi);

  protected readonly stars = STARS;
  protected readonly fiveStars = [1, 2, 3, 4, 5];
  protected readonly pageSize = PAGE_SIZE;
  /** ?stars=5 filters, ?page=2 pages (both kept in the URL). */
  protected readonly query = queryState(
    { stars: 0, page: 1 },
    { allowed: { stars: [0, ...STARS] } },
  );

  protected readonly ratings = remoteData(
    () =>
      this.api.getMyProfile().pipe(
        switchMap((profile) => this.api.getSupplierRatings(profile.id)),
        map((res) => res.data),
      ),
    { errorMessage: 'حدث خطأ في جلب التقييمات' },
  );

  private readonly all = computed(() => this.ratings.value()?.ratings ?? []);

  /** How many ratings per star value (for the bars). */
  protected readonly distribution = computed(() => {
    const list = this.all();
    return STARS.map((star) => {
      const count = list.filter((r) => Math.round(r.rate) === star).length;
      return { star, count, percent: list.length ? Math.round((count / list.length) * 100) : 0 };
    });
  });

  private readonly filtered = computed(() => {
    const star = this.query.value().stars;
    return star ? this.all().filter((r) => Math.round(r.rate) === star) : this.all();
  });
  protected readonly total = computed(() => this.filtered().length);
  protected readonly totalPages = computed(() => Math.ceil(this.total() / PAGE_SIZE));
  protected readonly page = computed(() =>
    Math.min(this.query.value().page, Math.max(1, this.totalPages())),
  );
  protected readonly visible = computed(() =>
    this.filtered().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE),
  );

  protected filterBy(star: number): void {
    this.query.set({ stars: this.query.value().stars === star ? 0 : star, page: 1 });
  }

  protected initials(name: string): string {
    return (name || '؟').trim().charAt(0);
  }
}
