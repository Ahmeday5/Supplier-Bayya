import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormRecord, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, startWith } from 'rxjs';
import { DeliveryStationsApi } from '../../data-access/delivery-stations-api.service';
import { DEFAULT_MIN_ORDER, MIN_ORDER_VALIDATORS } from '../../delivery-station.rules';
import { AllDeliveryStation } from '../../models/delivery-station.model';
import { remoteData } from '../../../../core/data/remote-data';
import { queryState } from '../../../../core/routing/query-state';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { SearchInputComponent } from '../../../../shared/ui/search-input/search-input.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import { errorOf } from '../../../../shared/forms/form-errors';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';

type MinOrderControl = FormControl<number | null>;

/** All delivery zones; the supplier selects some and sets a minimum order for each. */
@Component({
  selector: 'app-all-delivery-station',
  standalone: true,
  imports: [
    PageHeroComponent,
    ReactiveFormsModule,
    RouterLink,
    RangePipe,
    SearchInputComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './all-delivery-station.component.html',
  styleUrls: ['./all-delivery-station.component.scss'],
})
export class AllDeliveryStationComponent {
  private readonly api = inject(DeliveryStationsApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly errorOf = errorOf;
  protected readonly query = queryState({ q: '' });

  protected readonly stations = remoteData(() => this.api.getAllDeliveryStations());
  /**
   * Zones already added → shown as "مضافة". MyDeliveryStation.id is the zone id
   * (the update/delete endpoints use it as deliveryStationId). A failure here only
   * disables the marker.
   */
  private readonly mine = remoteData(() =>
    this.api.getMyDeliveryStations().pipe(catchError(() => of([]))),
  );
  private readonly mineIds = computed(() => new Set((this.mine.value() ?? []).map((s) => s.id)));

  protected readonly filtered = computed(() => {
    const q = this.query.value().q.toLowerCase();
    return (this.stations.value() ?? []).filter((s) => !q || s.name.toLowerCase().includes(q));
  });

  /** Selected zone id → its minimum order control. */
  protected readonly form = new FormRecord<MinOrderControl>({});
  private readonly formValue = toSignal(this.form.valueChanges.pipe(startWith({})), {
    initialValue: {},
  });
  protected readonly selectedCount = computed(() => Object.keys(this.formValue()).length);

  /** Bulk value for "تطبيق على الكل". */
  protected readonly bulk = new FormControl<number | null>(DEFAULT_MIN_ORDER, MIN_ORDER_VALIDATORS);
  protected readonly saving = signal(false);

  protected isAdded(station: AllDeliveryStation): boolean {
    return this.mineIds().has(station.id);
  }

  protected isSelected(id: number): boolean {
    return this.form.contains(String(id));
  }

  protected control(id: number): MinOrderControl {
    return this.form.controls[String(id)];
  }

  protected toggle(station: AllDeliveryStation): void {
    if (this.isAdded(station)) return;
    const key = String(station.id);
    if (this.form.contains(key)) {
      this.form.removeControl(key);
    } else {
      const start = this.bulk.valid ? this.bulk.value : DEFAULT_MIN_ORDER;
      this.form.addControl(key, new FormControl<number | null>(start, MIN_ORDER_VALIDATORS));
    }
  }

  /** Select / unselect every visible zone that isn't already added. */
  protected toggleAllVisible(): void {
    const candidates = this.filtered().filter((s) => !this.isAdded(s));
    const allSelected = candidates.every((s) => this.isSelected(s.id));
    for (const s of candidates) {
      if (allSelected === this.isSelected(s.id)) this.toggle(s);
    }
  }

  protected readonly allVisibleSelected = computed(() => {
    this.formValue();
    const candidates = this.filtered().filter((s) => !this.isAdded(s));
    return candidates.length > 0 && candidates.every((s) => this.isSelected(s.id));
  });

  protected applyBulk(): void {
    if (this.bulk.invalid) {
      this.bulk.markAsTouched();
      return;
    }
    for (const control of Object.values(this.form.controls)) {
      control.setValue(this.bulk.value);
    }
    this.toast.info(`تم تطبيق ${this.bulk.value} ج.م على ${this.selectedCount()} منطقة`);
  }

  protected clear(): void {
    for (const key of Object.keys(this.form.controls)) this.form.removeControl(key);
  }

  protected submit(): void {
    if (!this.selectedCount()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('راجع الحد الأدنى للمناطق المحددة');
      return;
    }

    const payload = Object.entries(this.form.getRawValue()).map(([id, price]) => ({
      deliveryStationId: Number(id),
      minimumOrderPrice: Number(price),
    }));

    this.saving.set(true);
    this.api
      .addDeliveryStations(payload)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(`تمت إضافة ${payload.length} منطقة لمناطق توصيلك`);
          this.router.navigate(['/delivery-stations']);
        },
        error: (err) => this.toast.error(err.message || 'فشل إضافة المناطق'),
      });
  }
}
