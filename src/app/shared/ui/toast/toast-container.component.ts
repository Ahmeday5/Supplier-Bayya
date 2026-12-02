import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService, ToastType } from './toast.service';

const META: Record<ToastType, { icon: string; title: string }> = {
  success: { icon: 'fa-solid fa-circle-check', title: 'تم بنجاح' },
  danger: { icon: 'fa-solid fa-circle-exclamation', title: 'حدث خطأ' },
  warning: { icon: 'fa-solid fa-triangle-exclamation', title: 'تنبيه' },
  info: { icon: 'fa-solid fa-circle-info', title: 'معلومة' },
};

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="toast-stack" aria-live="polite" aria-label="الإشعارات">
      @for (toast of toastService.toasts(); track toast.id) {
        @let meta = META[toast.type];
        <div class="toast toast--{{ toast.type }}" role="status">
          <span class="toast__icon"><i [class]="meta.icon" aria-hidden="true"></i></span>
          <div class="toast__body">
            <strong class="toast__title">{{ meta.title }}</strong>
            <p class="toast__message">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            class="toast__close"
            aria-label="إغلاق الإشعار"
            (click)="toastService.dismiss(toast.id)"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
          <span class="toast__progress" [style.animation-duration.ms]="toast.duration"></span>
        </div>
      }
    </section>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      top: calc(var(--shell-topbar-h) + 8px);
      inset-inline-start: 50%;
      transform: translateX(50%);
      z-index: 1090; /* above modals */
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: min(92vw, 400px);
      pointer-events: none;
    }
    @media (min-width: 768px) {
      .toast-stack {
        top: 16px;
        inset-inline-start: auto;
        inset-inline-end: 20px;
        transform: none;
      }
    }
    .toast {
      --accent: var(--c-info);
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px 14px 16px;
      border-radius: var(--r-md);
      background: var(--c-surface);
      border: 1px solid var(--c-border);
      box-shadow: var(--sh-lg);
      overflow: hidden;
      pointer-events: auto;
      animation: toast-in var(--t-slow) var(--ease-spring) both;
    }
    .toast--success {
      --accent: var(--c-success);
    }
    .toast--danger {
      --accent: var(--c-danger);
    }
    .toast--warning {
      --accent: var(--c-warning);
    }
    .toast__icon {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 34px;
      height: 34px;
      border-radius: 10px;
      color: var(--accent);
      background: color-mix(in srgb, var(--accent) 12%, transparent);
    }
    .toast__body {
      flex: 1;
      min-width: 0;
    }
    .toast__title {
      display: block;
      font-size: var(--fs-sm);
      color: var(--c-ink-900);
    }
    .toast__message {
      margin: 2px 0 0;
      font-size: var(--fs-sm);
      color: var(--c-text-2);
      word-break: break-word;
    }
    .toast__close {
      border: 0;
      background: transparent;
      color: var(--c-faint);
      width: 28px;
      height: 28px;
      border-radius: 8px;
      cursor: pointer;
      transition:
        background var(--t-fast),
        color var(--t-fast);
    }
    .toast__close:hover {
      background: var(--c-surface-2);
      color: var(--c-text);
    }
    .toast__progress {
      position: absolute;
      inset-inline: 0;
      bottom: 0;
      height: 3px;
      background: var(--accent);
      transform-origin: right;
      animation: toast-progress linear forwards;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(-12px) scale(0.96);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    @keyframes toast-progress {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly META = META;
}
