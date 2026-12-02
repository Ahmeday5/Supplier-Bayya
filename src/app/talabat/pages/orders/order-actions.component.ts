import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { filter, finalize, of, switchMap } from 'rxjs';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { TalabatVendorOrdersService } from '../../data-access/talabat-vendor-orders.service';
import { ORDER_STATUSES, ORDER_TRANSITIONS, OrderStatus, StatusAction } from '../../models/enums';
import { OrderDto } from '../../models/talabat.models';

const QUICK_REASONS = [
  'المنتج غير متوفر',
  'المحل مزدحم حاليًا',
  'العنوان خارج نطاق التوصيل',
  'المحل مغلق',
];

/**
 * The status buttons allowed for an order (only valid transitions are shown).
 * Reject asks for an optional reason; other moves ask for a quick confirmation
 * (except Accept, the hot path). In `compact` mode (list cards), pharmacy orders
 * with a prescription link to the details page so it is reviewed first.
 */
@Component({
  selector: 'app-order-actions',
  standalone: true,
  imports: [FormsModule, RouterLink, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (needsPrescriptionReview()) {
      <a
        class="ui-btn ui-btn--primary"
        [class.ui-btn--sm]="compact()"
        [routerLink]="['/talabat-vendor/orders', order().id]"
      >
        <i class="fa-solid fa-file-prescription" aria-hidden="true"></i> مراجعة الروشتة
      </a>
    } @else {
      @for (action of actions(); track action.to) {
        <button
          type="button"
          class="ui-btn ui-btn--{{ action.style }}"
          [class.ui-btn--sm]="compact()"
          [class.is-loading]="busy() === action.to"
          [disabled]="!!busy()"
          (click)="run(action)"
        >
          <i class="fa-solid {{ action.icon }}" aria-hidden="true"></i>{{ action.label }}
        </button>
      }
    }

    @if (rejecting()) {
      <app-modal
        title="رفض الطلب"
        size="md"
        [dismissible]="!busy()"
        (closed)="rejecting.set(false)"
      >
        <div class="reject">
          <p class="reject__q">
            هل تريد رفض الطلب <strong class="ui-num">#{{ order().id }}</strong
            >؟
          </p>
          <div class="ui-callout ui-callout--warning">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
            <div>
              سيتم إرجاع الكميات للمخزون تلقائيًا،
              @if (order().paymentMethod === 'Wallet') {
                <strong>وسيُسترد المبلغ لمحفظة العميل</strong> لأنه دفع بالمحفظة.
              } @else {
                ويتم إشعار العميل فورًا.
              }
            </div>
          </div>

          <p class="ui-field__label">سبب الرفض (اختياري)</p>
          <div class="reject__chips">
            @for (r of reasons; track r) {
              <button type="button" class="chip" [class.is-on]="reason === r" (click)="reason = r">
                {{ r }}
              </button>
            }
          </div>
          <label class="visually-hidden" for="reject-reason">سبب الرفض</label>
          <textarea
            id="reject-reason"
            class="ui-textarea"
            [(ngModel)]="reason"
            maxlength="500"
            placeholder="اكتب سببًا يظهر للعميل…"
          ></textarea>
        </div>
        <div modal-footer class="ui-row">
          <button
            type="button"
            class="ui-btn ui-btn--ghost"
            [disabled]="!!busy()"
            (click)="rejecting.set(false)"
          >
            تراجع
          </button>
          <button
            type="button"
            class="ui-btn ui-btn--danger"
            [class.is-loading]="busy() === 'Rejected'"
            (click)="confirmReject()"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i> رفض الطلب
          </button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .reject {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .reject__q {
      margin: 0;
      font-weight: 600;
    }
    .reject__chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chip {
      padding: 6px 12px;
      border: 1px solid var(--c-border-strong);
      border-radius: 999px;
      background: var(--c-surface);
      font: inherit;
      font-size: var(--fs-xs);
      cursor: pointer;
      transition: all var(--t-fast);
    }
    .chip:hover {
      border-color: var(--c-danger);
      color: var(--c-danger);
    }
    .chip.is-on {
      background: var(--c-danger);
      border-color: var(--c-danger);
      color: #fff;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
  `,
})
export class OrderActionsComponent {
  private readonly api = inject(TalabatVendorOrdersService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly order = input.required<OrderDto>();
  readonly compact = input(false);
  /** Emits the new status after the server accepted the change. */
  readonly changed = output<OrderStatus>();

  protected readonly reasons = QUICK_REASONS;
  protected readonly actions = computed(() => ORDER_TRANSITIONS[this.order().status]);
  protected readonly needsPrescriptionReview = computed(
    () =>
      this.compact() && this.order().status === 'Pending' && !!this.order().prescriptionImageUrl,
  );
  protected readonly busy = signal<OrderStatus | null>(null);
  protected readonly rejecting = signal(false);
  protected reason = '';

  protected run(action: StatusAction): void {
    if (action.to === 'Rejected') {
      this.reason = '';
      this.rejecting.set(true);
      return;
    }
    const confirm$ =
      action.to === 'Accepted'
        ? of(true)
        : this.confirmDialog.ask({
            message: `تغيير حالة الطلب #${this.order().id} إلى "${ORDER_STATUSES[action.to].label}"؟`,
            note: 'سيتم إشعار العميل بالتحديث.',
            confirmText: action.label,
          });

    confirm$
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.change(action.to));
  }

  protected confirmReject(): void {
    this.change('Rejected', this.reason.trim(), () => this.rejecting.set(false));
  }

  private change(status: OrderStatus, reason?: string, done?: () => void): void {
    this.busy.set(status);
    of(null)
      .pipe(
        switchMap(() => this.api.changeStatus(this.order().id, status, reason)),
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          done?.();
          this.toast.success(res.message || `تم تحديث الطلب: ${ORDER_STATUSES[status].label}`);
          this.changed.emit(status);
        },
        error: (err) => this.toast.error(err.message),
      });
  }
}
