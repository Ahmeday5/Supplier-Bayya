import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Friendly "nothing here yet" block for lists.
 *   <app-empty-state icon="fa-store" title="لا توجد محلات" message="ابدأ بإضافة أول محل">
 *     <button class="ui-btn ui-btn--primary">إضافة محل</button>
 *   </app-empty-state>
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state">
      <span class="state__icon"><i class="fa-solid {{ icon() }}" aria-hidden="true"></i></span>
      <h3 class="state__title">{{ title() }}</h3>
      @if (message()) {
        <p class="state__message">{{ message() }}</p>
      }
      <div class="state__actions"><ng-content /></div>
    </div>
  `,
  styleUrl: './state.scss',
})
export class EmptyStateComponent {
  readonly icon = input('fa-inbox');
  readonly title = input.required<string>();
  readonly message = input('');
}
