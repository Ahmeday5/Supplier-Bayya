import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { StoreDto } from '../../models/talabat.models';

/** Approval / open state of a store as one clear badge. */
@Component({
  selector: 'app-store-status',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!store().isApproved) {
      <span class="ui-badge ui-badge--warning" title="لن يظهر المحل للعملاء قبل موافقة الإدارة">
        <i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> في انتظار موافقة الإدارة
      </span>
    } @else if (store().isActive) {
      <span class="ui-badge ui-badge--success ui-badge--dot">مفتوح</span>
    } @else {
      <span class="ui-badge ui-badge--dot">مغلق</span>
    }
  `,
})
export class StoreStatusComponent {
  readonly store = input.required<StoreDto>();
}
