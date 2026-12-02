import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { filter, finalize, switchMap, timer } from 'rxjs';
import { MyDeliveryStation } from '../../models/delivery-station.model';
import { DeliveryStationsApi } from '../../data-access/delivery-stations-api.service';
import { MIN_ORDER_VALIDATORS } from '../../delivery-station.rules';
import { remoteData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { SearchInputComponent } from '../../../../shared/ui/search-input/search-input.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { EgpPipe } from '../../../../shared/pipes/format.pipes';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import { errorOf } from '../../../../shared/forms/form-errors';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';

const LEAVE_MS = 360;

/** The supplier's delivery zones and the minimum order price for each. */
@Component({
  selector: 'app-my-delivery-station',
  standalone: true,
  imports: [
    PageHeroComponent,
    StatCardComponent,
    ReactiveFormsModule,
    RouterLink,
    EgpPipe,
    RangePipe,
    SearchInputComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-delivery-station.component.html',
  styleUrls: ['./my-delivery-station.component.scss'],
})
export class MyDeliveryStationComponent {
  private readonly api = inject(DeliveryStationsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly errorOf = errorOf;
  protected readonly query = queryState({ q: '' });
  protected readonly stations = remoteData(() => this.api.getMyDeliveryStations());

  protected readonly all = computed(() => this.stations.value() ?? []);
  protected readonly filtered = computed(() => {
    const q = this.query.value().q.toLowerCase();
    return this.all().filter((s) => !q || s.deliveryStationName.toLowerCase().includes(q));
  });
  protected readonly summary = computed(() => {
    const list = this.all();
    if (!list.length) return null;
    const prices = list.map((s) => s.minimumOrderPrice);
    return {
      count: list.length,
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.reduce((a, b) => a + b, 0) / prices.length,
    };
  });

  /** One row is edited at a time. */
  protected readonly editingId = signal<number | null>(null);
  protected readonly editControl = new FormControl<number | null>(null, MIN_ORDER_VALIDATORS);
  protected readonly savingId = signal<number | null>(null);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly leaving = signal<ReadonlySet<number>>(new Set());

  protected startEdit(station: MyDeliveryStation): void {
    this.editingId.set(station.id);
    this.editControl.reset(station.minimumOrderPrice);
    // Focus the input once it's rendered.
    setTimeout(() => document.getElementById(`zone-${station.id}`)?.focus());
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected save(station: MyDeliveryStation): void {
    if (this.editControl.invalid) {
      this.editControl.markAsTouched();
      return;
    }
    const price = Number(this.editControl.value);
    if (price === station.minimumOrderPrice) {
      this.cancelEdit();
      return;
    }

    this.savingId.set(station.id);
    this.api
      .updateDeliveryStation({ deliveryStationId: station.id, minimumOrderPrice: price })
      .pipe(
        finalize(() => this.savingId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(`تم تحديث الحد الأدنى لـ ${station.deliveryStationName}`);
          this.stations.update((list) =>
            list?.map((s) => (s.id === station.id ? { ...s, minimumOrderPrice: price } : s)),
          );
          this.cancelEdit();
        },
        error: (err) => this.toast.error(err.message || 'فشل تحديث المنطقة'),
      });
  }

  protected remove(station: MyDeliveryStation): void {
    this.confirmDialog
      .ask({
        title: 'إزالة منطقة توصيل',
        message: `إزالة "${station.deliveryStationName}" من مناطقك؟`,
        note: 'لن تستقبل طلبات من هذه المنطقة بعد الإزالة، ويمكنك إضافتها مرة أخرى لاحقًا.',
        confirmText: 'إزالة',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.deletingId.set(station.id);
          return this.api
            .deleteSupplierDeliveryStation(station.id)
            .pipe(finalize(() => this.deletingId.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success('تمت إزالة المنطقة');
          this.leaving.update((set) => new Set(set).add(station.id));
          timer(LEAVE_MS)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() =>
              this.stations.update((list) => list?.filter((s) => s.id !== station.id)),
            );
        },
        error: (err) => this.toast.error(err.message || 'فشل إزالة المنطقة'),
      });
  }
}
