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
import { finalize, Observable, startWith } from 'rxjs';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { applyServerErrors, errorOf } from '../../../shared/forms/form-errors';
import { EgpPipe } from '../../../shared/pipes/format.pipes';
import { ProductsApi } from '../data-access/products-api.service';
import { allProducts, Product } from '../models/product.model';

/** What the dialog is for: adding a catalog product, or editing one of mine. */
export type ProductDialogMode =
  { kind: 'add'; product: allProducts } | { kind: 'edit'; product: Product };

const INTEGER = Validators.pattern(/^\d+$/);
const MAX_PRICE = 1_000_000;

/** "Before discount" (optional, 0 = no offer) must be higher than the current price. */
function offerValidator(group: AbstractControl): ValidationErrors | null {
  const { priceNow, priceBefore } = group.value as { priceNow: number; priceBefore: number | null };
  if (!priceBefore) return null;
  return Number(priceBefore) > Number(priceNow)
    ? null
    : { offer: 'السعر قبل الخصم يجب أن يكون أكبر من السعر الحالي' };
}

/**
 * The ONE form for a supplier product (add from catalog + edit), so both flows
 * share the same fields, rules and messages.
 */
@Component({
  selector: 'app-product-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, EgpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form-dialog.component.html',
  styleUrl: './product-form-dialog.component.scss',
})
export class ProductFormDialogComponent implements OnInit {
  private readonly api = inject(ProductsApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly mode = input.required<ProductDialogMode>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly errorOf = errorOf;
  protected readonly saving = signal(false);
  protected readonly isEdit = computed(() => this.mode().kind === 'edit');

  /** Name / image / meta of the product, whatever the mode. */
  protected readonly header = computed(() => {
    const m = this.mode();
    return m.kind === 'add'
      ? {
          name: m.product.name,
          image: m.product.imageUrl,
          meta: [m.product.company, m.product.category].filter(Boolean).join(' · '),
        }
      : {
          name: m.product.productName,
          image: m.product.productImageUrl,
          meta: m.product.isAvailable ? 'متوفر' : 'غير متوفر حاليًا',
        };
  });

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      priceNow: [
        null as number | null,
        [Validators.required, Validators.min(0.01), Validators.max(MAX_PRICE)],
      ],
      priceBefore: [null as number | null, [Validators.min(0), Validators.max(MAX_PRICE)]],
      quantity: [1, [Validators.required, Validators.min(0), INTEGER]],
      maxOrderLimit: [1, [Validators.required, Validators.min(1), INTEGER]],
      status: ['Active' as 'Active' | 'NotActive', Validators.required],
      productDescription: ['', Validators.maxLength(1000)],
    },
    { validators: offerValidator },
  );

  private readonly value = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  /** Live "خصم 20%" preview. */
  protected readonly discount = computed(() => {
    const { priceNow, priceBefore } = this.value();
    const now = Number(priceNow);
    const before = Number(priceBefore);
    if (!now || !before || before <= now) return null;
    return { percent: Math.round(((before - now) / before) * 100), saved: before - now };
  });

  /** Soft warning (not an error): limit per order higher than the stock. */
  protected readonly limitAboveStock = computed(() => {
    const { quantity, maxOrderLimit } = this.value();
    return Number(quantity) > 0 && Number(maxOrderLimit) > Number(quantity);
  });

  ngOnInit(): void {
    const m = this.mode();
    if (m.kind === 'add') {
      // A new listing needs stock.
      this.form.controls.quantity.addValidators(Validators.min(1));
      return;
    }
    const p = m.product;
    this.form.reset({
      priceNow: p.priceNow,
      priceBefore: p.priceBefore || null,
      quantity: p.quantity,
      maxOrderLimit: p.maxOrderLimit || 1,
      status: p.status === 'NotActive' ? 'NotActive' : 'Active',
      productDescription: p.productDescription ?? '',
    });
  }

  protected setStatus(status: 'Active' | 'NotActive'): void {
    this.form.controls.status.setValue(status);
    this.form.markAsDirty();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      priceNow: Number(v.priceNow),
      priceBefore: Number(v.priceBefore) || 0,
      quantity: Number(v.quantity),
      maxOrderLimit: Number(v.maxOrderLimit),
      status: v.status,
      productDescription: v.productDescription.trim(),
    };

    const m = this.mode();
    const request: Observable<unknown> =
      m.kind === 'add'
        ? this.api.addSupplierProduct({ productId: m.product.id, ...body })
        : this.api.updateSupplierProduct(m.product.id, body);

    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(m.kind === 'add' ? 'تمت إضافة المنتج لمنتجاتك' : 'تم حفظ التعديلات');
          this.saved.emit();
        },
        error: (err) => {
          if (!applyServerErrors(this.form, err)) {
            this.toast.error(
              err.message || (m.kind === 'add' ? 'فشل إضافة المنتج' : 'فشل حفظ التعديلات'),
            );
          }
        },
      });
  }
}
