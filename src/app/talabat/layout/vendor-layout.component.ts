import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ShellComponent } from '../../shared/ui/shell/shell.component';
import { NavSection, UserMenuItem } from '../../shared/ui/shell/shell.model';
import { ConfirmDialogService } from '../../shared/ui/confirm-dialog/confirm-dialog.service';
import { VENDOR_LOGIN_URL, VendorSession } from '../core/vendor-session.service';
import { NewOrdersWatcher } from './new-orders-watcher.service';

const USER_MENU: UserMenuItem[] = [
  { id: 'stores', label: 'محلاتي', icon: 'fa-solid fa-store', path: '/talabat-vendor/stores' },
  { id: 'logout', label: 'تسجيل الخروج', icon: 'fa-solid fa-right-from-bracket', separated: true },
];

/** Store-owner dashboard frame. Owns the new-orders watcher for the whole area. */
@Component({
  selector: 'app-vendor-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ShellComponent],
  providers: [NewOrdersWatcher],
  host: { '(document:pointerdown)': 'watcher.unlockAudio()' },
  template: `
    <app-shell
      brandTitle="بيّاع طلبات"
      brandSubtitle="لوحة أصحاب المحلات"
      storageKey="vendor.sidebarCollapsed"
      [nav]="nav"
      [user]="shellUser()"
      [userMenu]="userMenu"
      (menuAction)="onMenuAction($event)"
    >
      <button
        shell-actions
        type="button"
        class="alerts-btn"
        [class.is-on]="watcher.alertsEnabled()"
        (click)="toggleAlerts()"
        [attr.aria-pressed]="watcher.alertsEnabled()"
        [title]="
          watcher.alertsEnabled()
            ? 'التنبيهات مفعّلة (صوت + إشعار) — اضغط للإيقاف'
            : 'فعّل التنبيهات لتسمع صوتًا عند وصول طلب جديد'
        "
      >
        <i
          class="fa-solid"
          [class.fa-bell]="watcher.alertsEnabled()"
          [class.fa-bell-slash]="!watcher.alertsEnabled()"
          aria-hidden="true"
        ></i>
        <span class="alerts-btn__text">
          {{ watcher.alertsEnabled() ? 'التنبيهات مفعّلة' : 'تفعيل التنبيهات' }}
        </span>
        @if (watcher.pendingCount() > 0) {
          <span class="alerts-btn__count ui-num">{{ watcher.pendingCount() }}</span>
        }
      </button>

      <router-outlet />
    </app-shell>
  `,
  styles: `
    .alerts-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 40px;
      padding: 0 14px;
      border: 1px solid var(--c-border);
      border-radius: var(--r-md);
      background: var(--c-surface);
      color: var(--c-muted);
      font: inherit;
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all var(--t-fast);
    }
    .alerts-btn:hover {
      border-color: var(--c-primary-200);
      color: var(--c-primary-700);
    }
    .alerts-btn.is-on {
      color: var(--c-success);
      background: var(--c-success-soft);
      border-color: transparent;
    }
    .alerts-btn:not(.is-on) i {
      animation: wiggle 2.4s ease-in-out infinite;
    }
    .alerts-btn__count {
      text-align: center;
      position: absolute;
      top: -6px;
      inset-inline-end: -6px;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--c-danger);
      color: #fff;
      font-size: 11px;
      line-height: 20px;
      animation: ui-pulse-ring 2s infinite;
    }
    @media (max-width: 576px) {
      .alerts-btn__text {
        display: none;
      }
    }
    @keyframes wiggle {
      0%,
      80%,
      100% {
        transform: rotate(0);
      }
      85% {
        transform: rotate(14deg);
      }
      90% {
        transform: rotate(-12deg);
      }
      95% {
        transform: rotate(6deg);
      }
    }
  `,
})
export class VendorLayoutComponent {
  private readonly session = inject(VendorSession);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly watcher = inject(NewOrdersWatcher);

  protected readonly userMenu = USER_MENU;

  protected readonly nav: NavSection[] = [
    {
      title: 'الرئيسية',
      items: [
        { label: 'لوحة التحكم', icon: 'fa-solid fa-gauge-high', path: '/talabat-vendor/dashboard' },
        {
          label: 'الطلبات',
          icon: 'fa-solid fa-receipt',
          path: '/talabat-vendor/orders',
          badge: () => this.watcher.pendingCount(),
        },
      ],
    },
    {
      title: 'إدارة النشاط',
      items: [{ label: 'محلاتي', icon: 'fa-solid fa-store', path: '/talabat-vendor/stores' }],
    },
  ];

  protected readonly shellUser = computed(() => {
    const vendor = this.session.vendor();
    return vendor ? { name: vendor.fullName, subtitle: vendor.phoneNumber } : null;
  });

  protected toggleAlerts(): void {
    if (this.watcher.alertsEnabled()) this.watcher.disableAlerts();
    else void this.watcher.enableAlerts();
  }

  protected onMenuAction(id: string): void {
    if (id !== 'logout') return;
    this.confirmDialog
      .ask({ message: 'هل تريد تسجيل الخروج؟', confirmText: 'تسجيل الخروج', danger: true })
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.session.end();
        this.router.navigateByUrl(VENDOR_LOGIN_URL);
      });
  }
}
