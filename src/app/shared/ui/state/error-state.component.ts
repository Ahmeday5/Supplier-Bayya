import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Inline load error with a retry button. */
@Component({
  selector: 'app-error-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state state--error" role="alert">
      <span class="state__icon"><i class="fa-solid fa-wifi" aria-hidden="true"></i></span>
      <h3 class="state__title">{{ title() }}</h3>
      <p class="state__message">{{ message() }}</p>
      <div class="state__actions">
        <button type="button" class="ui-btn ui-btn--dark" (click)="retry.emit()">
          <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
          إعادة المحاولة
        </button>
      </div>
    </div>
  `,
  styleUrl: './state.scss',
})
export class ErrorStateComponent {
  readonly title = input('تعذّر تحميل البيانات');
  readonly message = input('حدث خطأ غير متوقع');
  readonly retry = output<void>();
}
