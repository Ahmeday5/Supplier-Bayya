import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ORDER_STATUSES, OrderStatus, STORE_TYPES, StoreType } from '../models/enums';

@Component({
  selector: 'app-order-status',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="ui-badge ui-badge--{{ meta().tone }}">
    <i class="fa-solid {{ meta().icon }}" aria-hidden="true"></i>{{ meta().label }}
  </span>`,
})
export class OrderStatusBadgeComponent {
  readonly status = input.required<OrderStatus>();
  protected readonly meta = computed(() => ORDER_STATUSES[this.status()]);
}

@Component({
  selector: 'app-store-type',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="ui-badge ui-badge--{{ meta().tone }}">
    <i class="fa-solid {{ meta().icon }}" aria-hidden="true"></i>{{ meta().label }}
  </span>`,
})
export class StoreTypeBadgeComponent {
  readonly type = input.required<StoreType>();
  protected readonly meta = computed(() => STORE_TYPES[this.type()]);
}
