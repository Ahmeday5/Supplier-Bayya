import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { remoteData } from '../../../core/data/remote-data';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { TalabatVendorOrdersService } from '../../data-access/talabat-vendor-orders.service';
import { NewOrdersWatcher } from '../../layout/new-orders-watcher.service';
import { PAYMENT_METHODS, STORE_TYPES } from '../../models/enums';
import { OrderStatusBadgeComponent } from '../../shared/badges';
import { CairoDatePipe, EgpPipe } from '../../shared/format';
import { mapsLink } from '../../shared/location/parse-location';
import { OrderActionsComponent } from './order-actions.component';

/** Progress steps shown on the timeline (final failure states are shown separately). */
const FLOW = ['Pending', 'Accepted', 'Preparing', 'OutForDelivery', 'Delivered'] as const;
const FLOW_LABELS = ['استلام الطلب', 'القبول', 'التجهيز', 'في الطريق', 'التسليم'];

@Component({
  selector: 'app-order-details',
  standalone: true,
  imports: [
    RouterLink,
    EgpPipe,
    CairoDatePipe,
    ModalComponent,
    ErrorStateComponent,
    OrderStatusBadgeComponent,
    OrderActionsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-details.page.html',
  styleUrl: './order-details.page.scss',
})
export class OrderDetailsPage {
  private readonly api = inject(TalabatVendorOrdersService);
  private readonly watcher = inject(NewOrdersWatcher);

  /** Route param. */
  readonly orderId = input.required<string>();

  protected readonly order = remoteData(() => this.api.get(Number(this.orderId())), {
    immediate: false,
  });
  protected readonly PAYMENT = PAYMENT_METHODS;
  protected readonly STORE_TYPES = STORE_TYPES;
  protected readonly flowLabels = FLOW_LABELS;

  protected readonly showPrescription = signal(false);
  protected readonly zoomed = signal(false);

  /** Index of the current step on the timeline (-1 when cancelled/rejected). */
  protected readonly step = computed(() => {
    const status = this.order.value()?.status;
    return status ? (FLOW as readonly string[]).indexOf(status) : -1;
  });
  protected readonly isClosed = computed(() => {
    const s = this.order.value()?.status;
    return s === 'Cancelled' || s === 'Rejected';
  });
  protected readonly itemsCount = computed(
    () => this.order.value()?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0,
  );
  protected readonly mapsLink = computed(() => {
    const o = this.order.value();
    return o ? mapsLink(o.deliveryLatitude, o.deliveryLongitude) : '';
  });
  /** Opens turn-by-turn directions in Google Maps (app on phones). */
  protected readonly directionsLink = computed(() => {
    const o = this.order.value();
    return o
      ? `https://www.google.com/maps/dir/?api=1&destination=${o.deliveryLatitude},${o.deliveryLongitude}`
      : '';
  });

  constructor() {
    effect(() => {
      this.orderId();
      untracked(() => this.order.reload());
    });
  }

  protected onChanged(): void {
    this.order.reload();
    this.watcher.refresh();
  }
}
