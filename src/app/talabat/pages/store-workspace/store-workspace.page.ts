import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import { StoreDto } from '../../models/talabat.models';
import { StoreCategoryBadgeComponent, SubCategoryChipsComponent } from '../../shared/badges';
import { CairoDatePipe } from '../../shared/format';
import { StoreFormDialogComponent } from '../stores/store-form-dialog.component';
import { StoreStatusComponent } from '../stores/store-status.component';
import { StoreContext } from './store-context';

/** /talabat-vendor/stores/:storeId — store header + tabs (overview, branches, products). */
@Component({
  selector: 'app-store-workspace',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ErrorStateComponent,
    StoreCategoryBadgeComponent,
    SubCategoryChipsComponent,
    StoreStatusComponent,
    StoreFormDialogComponent,
    CairoDatePipe,
  ],
  providers: [StoreContext],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './store-workspace.page.html',
  styleUrl: './store-workspace.page.scss',
})
export class StoreWorkspacePage {
  private readonly api = inject(TalabatStoresService);
  private readonly toast = inject(ToastService);
  protected readonly ctx = inject(StoreContext);

  /** Route param. */
  readonly storeId = input.required<string>();

  protected readonly editing = signal(false);
  protected readonly toggling = signal(false);

  protected readonly tabs = [
    { path: 'overview', label: 'نظرة عامة', icon: 'fa-circle-info' },
    { path: 'branches', label: 'الفروع والتوصيل', icon: 'fa-code-branch' },
    { path: 'products', label: 'المنتجات', icon: 'fa-box-open' },
  ];

  constructor() {
    effect(() => {
      const id = Number(this.storeId());
      untracked(() => this.ctx.load(id));
    });
  }

  protected onSaved(store: StoreDto): void {
    this.editing.set(false);
    this.ctx.patch(store);
  }

  protected toggleActive(store: StoreDto, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const isActive = checkbox.checked;
    this.toggling.set(true);
    this.api
      .setActive(store.id, isActive)
      .pipe(finalize(() => this.toggling.set(false)))
      .subscribe({
        next: (res) => {
          this.ctx.patch({ isActive });
          this.toast.success(res.message || (isActive ? 'تم فتح المحل' : 'تم إغلاق المحل'));
        },
        error: (err) => {
          checkbox.checked = !isActive;
          this.toast.error(err.message);
        },
      });
  }
}
