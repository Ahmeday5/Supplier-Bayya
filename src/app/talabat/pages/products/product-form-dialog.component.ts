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
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize, startWith } from 'rxjs';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { applyServerErrors, errorOf } from '../../../shared/forms/form-errors';
import {
  ProductFormValue,
  TalabatProductsService,
} from '../../data-access/talabat-products.service';
import { MainCategoryDto, ProductDto } from '../../models/talabat.models';
import { ImagePickerComponent } from '../../shared/image-picker.component';
import { ExtraField, productSections } from './product-fields';

/** "Before discount" price must be higher than the current price. */
function offerValidator(group: AbstractControl): ValidationErrors | null {
  const { price, priceBefore } = group.value as { price: number; priceBefore: number | null };
  if (priceBefore === null || (priceBefore as unknown) === '' || priceBefore === undefined)
    return null;
  return Number(priceBefore) > Number(price) ? null : { offer: true };
}

type ExtraValue = string | number | boolean | null;

function emptyOf(field: ExtraField): ExtraValue {
  if (field.kind === 'bool') return false;
  return field.kind === 'text' ? '' : null;
}

/**
 * One product form for every store: common fields + the sections enabled by the
 * store's main category flags (see productSections). Create when `product` is
 * null, edit otherwise.
 */
@Component({
  selector: 'app-product-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, ImagePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form-dialog.component.html',
  styleUrl: './product-form-dialog.component.scss',
})
export class ProductFormDialogComponent implements OnInit {
  private readonly api = inject(TalabatProductsService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly storeId = input.required<number>();
  /** The store's main category: its flags decide the sections shown. */
  readonly mainCategory = input.required<MainCategoryDto>();
  readonly product = input<ProductDto | null>(null);
  /** Existing categories → autocomplete suggestions. */
  readonly categories = input<string[]>([]);
  readonly saved = output<ProductDto>();
  readonly closed = output<void>();

  protected readonly errorOf = errorOf;
  protected readonly saving = signal(false);
  protected readonly sections = computed(() => productSections(this.mainCategory()));
  private readonly fields = computed(() => this.sections().flatMap((s) => s.fields));
  protected image: File | null = null;

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.maxLength(300)]],
      description: ['', Validators.maxLength(2000)],
      category: ['', Validators.maxLength(150)],
      price: [null as number | null, [Validators.required, Validators.min(0.01)]],
      priceBefore: [null as number | null],
      isAvailable: [true],
    },
    { validators: offerValidator },
  );
  /** Built from the enabled sections in ngOnInit. */
  protected extra = new FormGroup<Record<string, FormControl<ExtraValue>>>({});

  private readonly value = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  /** "Before discount" filled but not above the price — shown while typing, not only on blur. */
  protected readonly offerError = computed(() => {
    const { price, priceBefore } = this.value();
    if (priceBefore === null || priceBefore === undefined || String(priceBefore) === '') {
      return false;
    }
    return !(Number(priceBefore) > Number(price));
  });

  /** Percent off when the offer is valid, otherwise null. */
  protected readonly discount = computed(() => {
    const { price, priceBefore } = this.value();
    const now = Number(price);
    const before = Number(priceBefore);
    return now > 0 && before > now ? Math.round(((before - now) / before) * 100) : null;
  });

  protected pickCategory(category: string): void {
    this.form.controls.category.setValue(category);
    this.form.controls.category.markAsDirty();
  }

  ngOnInit(): void {
    const product = this.product();
    const controls: Record<string, FormControl<ExtraValue>> = {};
    for (const field of this.fields()) {
      // In edit mode the saved value wins, even when empty: a product saved before
      // stock tracking was turned on has no stock yet, so the owner must enter it.
      const initial = product
        ? ((product[field.key as keyof ProductDto] as ExtraValue | undefined) ?? emptyOf(field))
        : field.default;
      controls[field.key] = new FormControl<ExtraValue>(initial, field.validators ?? []);
    }
    this.extra = new FormGroup(controls);

    if (product) {
      this.form.reset({
        name: product.name,
        description: product.description ?? '',
        category: product.category ?? '',
        price: product.price,
        priceBefore: product.priceBefore ?? null,
        isAvailable: product.isAvailable,
      });
    }
  }

  protected extraControl(field: ExtraField): FormControl<ExtraValue> {
    return this.extra.controls[field.key];
  }

  protected save(): void {
    if (this.form.invalid || this.extra.invalid) {
      this.form.markAllAsTouched();
      this.extra.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const extra: ProductFormValue['extra'] = {};
    for (const field of this.fields()) {
      const raw = this.extra.controls[field.key].value;
      extra[field.api] = field.kind === 'text' ? String(raw ?? '').trim() : raw;
    }

    const value: ProductFormValue = {
      name: v.name.trim(),
      description: v.description.trim(),
      category: v.category.trim(),
      price: Number(v.price),
      priceBefore:
        v.priceBefore === null || (v.priceBefore as unknown) === '' ? null : Number(v.priceBefore),
      isAvailable: v.isAvailable,
      image: this.image,
      extra,
    };

    const product = this.product();
    const request = product
      ? this.api.update(product.id, value)
      : this.api.create(this.storeId(), value);

    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.toast.success(product ? 'تم حفظ المنتج' : 'تمت إضافة المنتج');
          this.saved.emit(result);
        },
        error: (err) => {
          const applied = applyServerErrors(this.form, err) || applyServerErrors(this.extra, err);
          if (!applied) this.toast.error(err.message);
        },
      });
  }
}
