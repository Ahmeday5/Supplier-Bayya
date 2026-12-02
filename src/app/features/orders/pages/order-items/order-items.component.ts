import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, map, Observable, throwError } from 'rxjs';
import { OrdersApi } from '../../data-access/orders-api.service';
import { Order, OrderItem, OrderStatus } from '../../models/order.model';
import { remoteData } from '../../../../core/data/remote-data';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { ArDatePipe, EgpPipe } from '../../../../shared/pipes/format.pipes';
import { errorOf } from '../../../../shared/forms/form-errors';
import {
  ORDER_STATUS_CONFIG,
  ORDER_STATUSES,
  orderStatusLabel,
  paymentLabel,
} from '../../order-status.config';

function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as string[]).includes(value);
}

@Component({
  selector: 'app-order-details',
  standalone: true,
  imports: [
    RouterModule,
    ReactiveFormsModule,
    ModalComponent,
    ErrorStateComponent,
    EgpPipe,
    ArDatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-items.component.html',
  styleUrl: './order-items.component.scss',
})
export class OrderItemsComponent implements OnInit {
  private readonly api = inject(OrdersApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Route params (/orders/:status/:id), bound by withComponentInputBinding(). */
  readonly status = input('');
  readonly id = input('');

  protected readonly orderData = remoteData(() => this.fetchOrder(), {
    immediate: false,
    errorMessage: 'حدث خطأ أثناء جلب تفاصيل الطلب',
  });
  protected readonly order = this.orderData.value;

  protected readonly statusLabel = orderStatusLabel;
  protected readonly paymentLabel = paymentLabel;
  protected readonly errorOf = errorOf;
  protected readonly config = computed(() => {
    const s = this.order()?.status;
    return s && isOrderStatus(s) ? ORDER_STATUS_CONFIG[s] : null;
  });
  protected readonly pieces = computed(
    () => this.order()?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
  );
  protected readonly canReturn = computed(() => this.order()?.status === 'Delivered');

  // ── Return modal ──
  protected readonly selectedItem = signal<OrderItem | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly returnQuantity = new FormControl<number | null>(1, {
    validators: [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)],
  });

  ngOnInit(): void {
    // Inputs are set by now, so the request can read them.
    this.orderData.reload();
  }

  /** Validates the URL and loads the order — any problem becomes the page error. */
  private fetchOrder(): Observable<Order> {
    const orderId = Number(this.id());
    const status = this.status();

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return throwError(() => new Error('معرف الطلب غير صالح'));
    }
    if (!isOrderStatus(status)) {
      return throwError(() => new Error('تعذر تحميل تفاصيل الطلب - حالة الطلب غير معروفة'));
    }

    // The API has no "get order by id", so findOrder walks every page of this status.
    return this.api.findOrder(status, orderId).pipe(
      map((found) => {
        if (!found) {
          throw new Error(`الطلب رقم ${orderId} غير موجود في حالة "${orderStatusLabel(status)}"`);
        }
        return found;
      }),
    );
  }

  protected openReturnModal(item: OrderItem): void {
    this.selectedItem.set(item);
    this.returnQuantity.setValidators([
      Validators.required,
      Validators.min(1),
      Validators.max(item.quantity),
      Validators.pattern(/^\d+$/),
    ]);
    this.returnQuantity.reset(1);
  }

  protected closeReturnModal(): void {
    this.selectedItem.set(null);
  }

  protected setQuantity(delta: number): void {
    const item = this.selectedItem();
    if (!item) return;
    const next = Math.min(item.quantity, Math.max(1, (this.returnQuantity.value ?? 0) + delta));
    this.returnQuantity.setValue(next);
    this.returnQuantity.markAsDirty();
  }

  protected confirmReturn(): void {
    const item = this.selectedItem();
    if (!item || this.isSubmitting()) return;
    if (this.returnQuantity.invalid) {
      this.returnQuantity.markAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.api
      .returnOrder([{ supplierOrderItemId: item.id, quantity: Number(this.returnQuantity.value) }])
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success('تم تسجيل المرتجع بنجاح');
          this.closeReturnModal();
          this.orderData.reload();
        },
        // Keep the modal open so the user can fix the quantity and retry.
        error: (err) => this.toast.error(err.message || 'فشل تأكيد المرتجع'),
      });
  }
}
