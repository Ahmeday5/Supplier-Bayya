import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize, startWith } from 'rxjs';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { applyServerErrors, errorOf } from '../../../shared/forms/form-errors';
import { TalabatBranchesService } from '../../data-access/talabat-branches.service';
import { BranchDto, UpsertBranch } from '../../models/talabat.models';
import { deliveryFee, EgpPipe } from '../../shared/format';
import { LocationInputComponent } from '../../shared/location/location-input.component';
import { LatLng } from '../../shared/location/parse-location';

const PREVIEW_DISTANCES = [1, 3, 5];

/** Both times, or none (24h). */
function hoursValidator(group: AbstractControl): ValidationErrors | null {
  const { is24h, openingTime, closingTime } = group.value as {
    is24h: boolean;
    openingTime: string;
    closingTime: string;
  };
  if (is24h) return null;
  return openingTime && closingTime ? null : { hours: 'حدد وقت الفتح والإغلاق أو اختر 24 ساعة' };
}

function locationValidator(group: AbstractControl): ValidationErrors | null {
  const { latitude, longitude } = group.value as { latitude: number; longitude: number };
  return latitude || longitude ? null : { location: 'حدد موقع الفرع بإحدى الطرق بالأسفل' };
}

/** With free delivery switched on, its minimum subtotal is required. */
function freeDeliveryValidator(group: AbstractControl): ValidationErrors | null {
  const { hasFreeDelivery, freeDeliveryThreshold } = group.value as {
    hasFreeDelivery: boolean;
    freeDeliveryThreshold: number | null;
  };
  if (!hasFreeDelivery) return null;
  return Number(freeDeliveryThreshold) > 0
    ? null
    : { freeDelivery: 'حدد قيمة الطلب التي يبدأ عندها التوصيل المجاني' };
}

@Component({
  selector: 'app-branch-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, LocationInputComponent, EgpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './branch-form-dialog.component.html',
  styleUrl: './branch-form-dialog.component.scss',
})
export class BranchFormDialogComponent implements OnInit {
  private readonly api = inject(TalabatBranchesService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly storeId = input.required<number>();
  readonly branch = input<BranchDto | null>(null);
  readonly saved = output<BranchDto>();
  readonly closed = output<void>();

  protected readonly errorOf = errorOf;
  protected readonly saving = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.maxLength(200)]],
      address: ['', [Validators.required, Validators.maxLength(500)]],
      phoneNumber: ['', [Validators.maxLength(20)]],
      latitude: [0],
      longitude: [0],
      deliveryRadiusKm: [5, [Validators.required, Validators.min(0.5), Validators.max(50)]],
      baseDeliveryFee: [0, [Validators.required, Validators.min(0)]],
      deliveryFeePerKm: [0, [Validators.required, Validators.min(0)]],
      hasFreeDelivery: [false],
      freeDeliveryThreshold: [null as number | null, [Validators.min(0)]],
      minimumOrderAmount: [0, [Validators.required, Validators.min(0)]],
      estimatedDeliveryMinutes: [30, [Validators.required, Validators.min(5), Validators.max(300)]],
      is24h: [false],
      openingTime: ['09:00'],
      closingTime: ['23:00'],
      isOpen: [true],
      isActive: [true],
    },
    { validators: [hoursValidator, locationValidator, freeDeliveryValidator] },
  );

  private readonly value = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  /** Live fee examples at 1 / 3 / 5 km. */
  protected readonly feePreview = computed(() => {
    const v = this.value();
    const rule = {
      baseDeliveryFee: Number(v.baseDeliveryFee) || 0,
      deliveryFeePerKm: Number(v.deliveryFeePerKm) || 0,
      freeDeliveryThreshold: v.hasFreeDelivery ? v.freeDeliveryThreshold : null,
    };
    const radius = Number(v.deliveryRadiusKm) || 0;
    return PREVIEW_DISTANCES.map((km) => ({
      km,
      fee: deliveryFee(rule, km),
      outOfRange: km > radius,
    }));
  });
  protected readonly freeThreshold = computed(() =>
    this.value().hasFreeDelivery ? Number(this.value().freeDeliveryThreshold) || 0 : 0,
  );
  protected readonly hasFreeDelivery = computed(() => !!this.value().hasFreeDelivery);
  protected readonly radius = computed(() => Number(this.value().deliveryRadiusKm) || 0);
  protected readonly is24h = computed(() => !!this.value().is24h);

  ngOnInit(): void {
    const b = this.branch();
    if (!b) return;
    const is24h = !b.openingTime && !b.closingTime;
    this.form.reset({
      name: b.name,
      address: b.address,
      phoneNumber: b.phoneNumber ?? '',
      latitude: b.latitude,
      longitude: b.longitude,
      deliveryRadiusKm: b.deliveryRadiusKm,
      baseDeliveryFee: b.baseDeliveryFee,
      deliveryFeePerKm: b.deliveryFeePerKm,
      hasFreeDelivery: !!b.freeDeliveryThreshold,
      freeDeliveryThreshold: b.freeDeliveryThreshold ?? null,
      minimumOrderAmount: b.minimumOrderAmount,
      estimatedDeliveryMinutes: b.estimatedDeliveryMinutes,
      is24h,
      openingTime: b.openingTime?.slice(0, 5) ?? '09:00',
      closingTime: b.closingTime?.slice(0, 5) ?? '23:00',
      isOpen: b.isOpen,
      isActive: b.isActive,
    });
  }

  protected setLocation({ lat, lng }: LatLng): void {
    this.form.patchValue({ latitude: lat, longitude: lng });
    this.form.markAsDirty();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('راجع الحقول المطلوبة قبل الحفظ');
      return;
    }
    const v = this.form.getRawValue();
    const body: UpsertBranch = {
      name: v.name.trim(),
      address: v.address.trim(),
      phoneNumber: v.phoneNumber.trim() || undefined,
      latitude: v.latitude,
      longitude: v.longitude,
      deliveryRadiusKm: Number(v.deliveryRadiusKm),
      baseDeliveryFee: Number(v.baseDeliveryFee),
      deliveryFeePerKm: Number(v.deliveryFeePerKm),
      freeDeliveryThreshold: v.hasFreeDelivery ? Number(v.freeDeliveryThreshold) : null,
      minimumOrderAmount: Number(v.minimumOrderAmount),
      estimatedDeliveryMinutes: Number(v.estimatedDeliveryMinutes),
      // Both or neither: null + null = open 24 hours.
      openingTime: v.is24h ? null : v.openingTime,
      closingTime: v.is24h ? null : v.closingTime,
      isOpen: v.isOpen,
      isActive: v.isActive,
    };

    const branch = this.branch();
    const request = branch
      ? this.api.update(branch.id, body)
      : this.api.create(this.storeId(), body);

    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.toast.success(branch ? 'تم حفظ بيانات الفرع' : 'تمت إضافة الفرع');
          this.saved.emit(result);
        },
        error: (err) => {
          if (!applyServerErrors(this.form, err)) this.toast.error(err.message);
        },
      });
  }
}
