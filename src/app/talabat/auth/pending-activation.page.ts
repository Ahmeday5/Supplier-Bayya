import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shown after registering, or when logging in to a not-yet-activated account. */
@Component({
  selector: 'app-pending-activation',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pending">
      <div class="pending__art" aria-hidden="true">
        <span class="pending__ring"></span>
        <i
          class="fa-solid"
          [class.fa-circle-check]="registered"
          [class.fa-hourglass-half]="!registered"
        ></i>
      </div>

      @if (registered) {
        <h1>تم التسجيل بنجاح 🎉</h1>
        <p class="lead">حسابك الآن في انتظار تفعيل الإدارة.</p>
      } @else {
        <h1>الحساب في انتظار التفعيل</h1>
        <p class="lead">{{ message }}</p>
      }

      <ol class="steps">
        <li class="is-done"><span>1</span> إنشاء الحساب وتأكيد الرقم</li>
        <li class="is-current"><span>2</span> مراجعة وتفعيل الحساب من الإدارة</li>
        <li><span>3</span> إضافة محلاتك وفروعك واستقبال الطلبات</li>
      </ol>

      <p class="note">عادةً تتم المراجعة خلال يوم عمل. جرّب تسجيل الدخول مرة أخرى بعد التفعيل.</p>

      <a routerLink="/talabat-vendor/login" class="ui-btn ui-btn--dark ui-btn--lg ui-btn--block">
        العودة لتسجيل الدخول
      </a>
    </div>
  `,
  styles: `
    .pending {
      text-align: center;
    }
    .pending__art {
      position: relative;
      display: inline-grid;
      place-items: center;
      width: 96px;
      height: 96px;
      margin-bottom: 20px;
      border-radius: 50%;
      background: var(--c-primary-50);
      color: var(--c-primary-600);
      font-size: 2.4rem;
    }
    .pending__ring {
      position: absolute;
      inset: -8px;
      border-radius: 50%;
      border: 2px dashed var(--c-primary-300);
      animation: ui-spin 12s linear infinite;
    }
    h1 {
      margin: 0 0 8px;
      font-size: var(--fs-xl);
      font-weight: 700;
      color: var(--c-ink-900);
    }
    .lead {
      margin: 0 0 24px;
      color: var(--c-muted);
    }
    .steps {
      margin: 0 0 20px;
      padding: 16px;
      list-style: none;
      text-align: start;
      border-radius: var(--r-lg);
      background: var(--c-surface-2);
      border: 1px solid var(--c-border);
    }
    .steps li {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      color: var(--c-muted);
      font-size: var(--fs-sm);
    }
    .steps span {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--c-border);
      font-weight: 700;
      font-size: var(--fs-xs);
    }
    .steps .is-done {
      color: var(--c-success);
    }
    .steps .is-done span {
      background: var(--c-success);
      color: #fff;
    }
    .steps .is-current {
      color: var(--c-ink-900);
      font-weight: 600;
    }
    .steps .is-current span {
      background: var(--c-primary-600);
      color: #fff;
      animation: ui-pulse-ring 2s infinite;
    }
    .note {
      margin: 0 0 20px;
      font-size: var(--fs-sm);
      color: var(--c-muted);
    }
  `,
})
export class PendingActivationPage {
  private readonly state = (history.state ?? {}) as { registered?: boolean; message?: string };
  protected readonly registered = !!this.state.registered;
  protected readonly message =
    this.state.message || 'حسابك لم يتم تفعيله بعد، سيتم إشعارك فور تفعيله من الإدارة.';
}
