import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ORDER_STATUSES, OrderStatus } from '../models/enums';
import { SubCategoryRefDto } from '../models/talabat.models';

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

/** A store's main category (from the API, never hardcoded). */
@Component({
  selector: 'app-store-category',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (name()) {
    <span class="ui-badge ui-badge--primary">
      <i class="fa-solid fa-layer-group" aria-hidden="true"></i>{{ name() }}
    </span>
  }`,
})
export class StoreCategoryBadgeComponent {
  readonly name = input<string | null | undefined>();
}

/** A store's sub categories as small chips (nothing when it has none). */
@Component({
  selector: 'app-sub-category-chips',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (items().length) {
    <ul class="chips" aria-label="الأقسام الفرعية">
      @for (sub of items(); track sub.id) {
        <li class="chip">{{ sub.nameAr }}</li>
      }
    </ul>
  }`,
  styles: `
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .chip {
      padding: 1px 8px;
      border-radius: var(--r-full);
      background: var(--c-surface-2);
      border: 1px solid var(--c-border);
      color: var(--c-text-2);
      font-size: 11px;
      font-weight: 600;
    }
  `,
})
export class SubCategoryChipsComponent {
  readonly items = input<
    readonly SubCategoryRefDto[],
    readonly SubCategoryRefDto[] | null | undefined
  >([], { transform: (v) => v ?? [] });
}
