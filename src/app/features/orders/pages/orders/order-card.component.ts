import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArDatePipe, EgpPipe } from '../../../../shared/pipes/format.pipes';
import { Order } from '../../models/order.model';
import {
  ORDER_STATUS_CONFIG,
  OrderAction,
  OrderActionConfig,
  paymentLabel,
} from '../../order-status.config';

const ITEMS_PREVIEW = 3;

/** One order in the list (presentational: the page runs the actions). */
@Component({
  selector: 'app-order-card',
  standalone: true,
  imports: [RouterLink, EgpPipe, ArDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-card.component.html',
  styleUrl: './order-card.component.scss',
  host: { '[class]': '"tone-" + config().tone' },
})
export class OrderCardComponent {
  readonly order = input.required<Order>();
  /** The action running for this order, if any. */
  readonly busy = input<OrderAction | undefined>(undefined);
  readonly action = output<OrderActionConfig>();

  protected readonly config = computed(() => ORDER_STATUS_CONFIG[this.order().status]);
  protected readonly initials = computed(() =>
    (this.order().buyerName || '؟')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join(''),
  );
  protected readonly previewItems = computed(() => this.order().items.slice(0, ITEMS_PREVIEW));
  protected readonly moreItems = computed(() =>
    Math.max(0, this.order().items.length - ITEMS_PREVIEW),
  );
  protected readonly pieces = computed(() =>
    this.order().items.reduce((sum, item) => sum + item.quantity, 0),
  );
  protected readonly payment = computed(() => paymentLabel(this.order().paymentMethod));
}
