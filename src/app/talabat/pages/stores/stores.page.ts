import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { remoteData } from '../../../core/data/remote-data';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EmptyStateComponent } from '../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { RangePipe } from '../../../shared/pipes/range.pipe';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import { StoreDto } from '../../models/talabat.models';
import { StoreCategoryBadgeComponent, SubCategoryChipsComponent } from '../../shared/badges';
import { StoreFormDialogComponent } from './store-form-dialog.component';
import { StoreStatusComponent } from './store-status.component';
import { PageHeroComponent } from '../../../shared/ui/page-hero/page-hero.component';

@Component({
  selector: 'app-stores',
  standalone: true,
  imports: [
    PageHeroComponent,
    RouterLink,
    RangePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    StoreCategoryBadgeComponent,
    SubCategoryChipsComponent,
    StoreFormDialogComponent,
    StoreStatusComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ui-page">
      <app-page-hero
        icon="fa-store"
        title="محلاتي"
        subtitle="أدِر محلاتك وفروعها ومنتجاتها. يمكنك امتلاك أكثر من محل وفي أقسام مختلفة."
      >
        <button
          hero-actions
          type="button"
          class="ui-btn ui-btn--primary"
          (click)="creating.set(true)"
        >
          <i class="fa-solid fa-plus" aria-hidden="true"></i> إضافة محل
        </button>
      </app-page-hero>

      @if (stores.error(); as err) {
        <app-error-state [message]="err" (retry)="stores.reload()" />
      } @else if (stores.loading() && !stores.value()) {
        <div class="ui-grid ui-stagger" style="--ui-grid-min: 300px">
          @for (i of 3 | range; track i) {
            <div class="ui-card">
              <span class="ui-skeleton" style="--h: 120px; border-radius: 16px 16px 0 0"></span>
              <div class="ui-card__body ui-stack" style="--ui-stack-gap: 10px">
                <span class="ui-skeleton" style="--w: 60%; --h: 18px"></span>
                <span class="ui-skeleton" style="--w: 40%"></span>
              </div>
            </div>
          }
        </div>
      } @else if (!stores.value()?.length) {
        <app-empty-state
          icon="fa-store"
          title="لم تضف أي محل بعد"
          message="أضف محلك الأول واختر قسمه، وابدأ استقبال الطلبات."
        >
          <button type="button" class="ui-btn ui-btn--primary" (click)="creating.set(true)">
            <i class="fa-solid fa-plus" aria-hidden="true"></i> إضافة أول محل
          </button>
        </app-empty-state>
      } @else {
        <div class="ui-grid ui-stagger" style="--ui-grid-min: 300px">
          @for (store of stores.value(); track store.id) {
            <article class="store ui-card ui-card--hover">
              <a class="store__cover" [routerLink]="[store.id]" [attr.aria-label]="store.name">
                @if (store.coverUrl) {
                  <img [src]="store.coverUrl" alt="" loading="lazy" />
                }
                <span class="store__logo ui-avatar" style="--size: 64px">
                  @if (store.logoUrl) {
                    <img [src]="store.logoUrl" alt="" loading="lazy" />
                  } @else {
                    {{ store.name.charAt(0) }}
                  }
                </span>
              </a>
              <div class="store__body">
                <div class="ui-row">
                  <app-store-category [name]="store.mainCategoryName" />
                  <app-store-status [store]="store" />
                </div>
                <app-sub-category-chips class="store__subs" [items]="store.subCategories" />
                <h3 class="store__name">
                  <a [routerLink]="[store.id]">{{ store.name }}</a>
                </h3>
                @if (store.description) {
                  <p class="store__desc">{{ store.description }}</p>
                }
                @if (store.branchesCount === 0) {
                  <p class="store__warn">
                    <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                    أضف فرعًا ليظهر المحل للعملاء
                  </p>
                }
              </div>
              <footer class="store__actions">
                <a class="ui-btn ui-btn--ghost ui-btn--sm" [routerLink]="[store.id, 'branches']">
                  <i class="fa-solid fa-code-branch" aria-hidden="true"></i>
                  الفروع <span class="ui-num">({{ store.branchesCount }})</span>
                </a>
                <a class="ui-btn ui-btn--ghost ui-btn--sm" [routerLink]="[store.id, 'products']">
                  <i class="fa-solid fa-box-open" aria-hidden="true"></i> المنتجات
                </a>
                <span class="ui-spacer"></span>
                <label class="ui-switch" [title]="store.isActive ? 'المحل مفتوح' : 'المحل مغلق'">
                  <input
                    type="checkbox"
                    [checked]="store.isActive"
                    [disabled]="togglingId() === store.id"
                    (change)="toggleActive(store, $event)"
                    [attr.aria-label]="'فتح/إغلاق ' + store.name"
                  />
                  <span></span>
                </label>
              </footer>
            </article>
          }
        </div>
      }
    </div>

    @if (creating()) {
      <app-store-form-dialog (saved)="onCreated($event)" (closed)="creating.set(false)" />
    }
  `,
  styles: `
    .store {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .store__cover {
      position: relative;
      display: block;
      height: 120px;
      background: linear-gradient(135deg, var(--c-ink-800), var(--c-primary-700));
    }
    .store__cover > img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform var(--t-slow) var(--ease-out);
    }
    .store:hover .store__cover > img {
      transform: scale(1.05);
    }
    .store__logo {
      position: absolute;
      bottom: -28px;
      inset-inline-start: 16px;
      border: 4px solid var(--c-surface);
      box-shadow: var(--sh-md);
      font-size: 1.5rem;
      background: var(--c-surface);
    }
    .store__body {
      flex: 1;
      padding: 40px 16px 12px;
    }
    .store__name {
      margin: 10px 0 4px;
      font-size: var(--fs-md);
      font-weight: 700;
    }
    .store__name a {
      color: var(--c-ink-900);
      text-decoration: none;
    }
    .store__name a:hover {
      color: var(--c-primary-600);
    }
    .store__subs {
      display: block;
      margin-top: 8px;
    }
    .store__desc {
      margin: 0;
      color: var(--c-muted);
      font-size: var(--fs-sm);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .store__warn {
      margin: 8px 0 0;
      font-size: var(--fs-xs);
      color: var(--c-warning);
      font-weight: 600;
    }
    .store__actions {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 10px 12px;
      border-top: 1px solid var(--c-border);
      background: var(--c-surface-2);
    }
  `,
})
export class StoresPage implements OnInit {
  private readonly api = inject(TalabatStoresService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** `?new=1` opens the create dialog (link from the dashboard). */
  readonly new = input<string>();

  protected readonly stores = remoteData(() => this.api.list());
  protected readonly creating = signal(false);
  protected readonly togglingId = signal<number | null>(null);

  ngOnInit(): void {
    if (this.new()) this.creating.set(true);
  }

  protected onCreated(store: StoreDto): void {
    this.creating.set(false);
    this.stores.update((list) => [store, ...(list ?? [])]);
    // Next step for a new store: its first branch.
    this.router.navigate(['/talabat-vendor/stores', store.id, 'branches']);
  }

  protected toggleActive(store: StoreDto, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const isActive = checkbox.checked;
    this.togglingId.set(store.id);
    this.api
      .setActive(store.id, isActive)
      .pipe(finalize(() => this.togglingId.set(null)))
      .subscribe({
        next: (res) => {
          this.stores.update((list) =>
            list?.map((s) => (s.id === store.id ? { ...s, isActive } : s)),
          );
          this.toast.success(res.message || (isActive ? 'تم فتح المحل' : 'تم إغلاق المحل'));
        },
        error: (err) => {
          checkbox.checked = !isActive; // revert the switch
          this.toast.error(err.message);
        },
      });
  }
}
