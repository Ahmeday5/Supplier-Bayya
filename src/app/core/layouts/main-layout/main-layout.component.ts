import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { ShellComponent } from '../../../shared/ui/shell/shell.component';
import { NavSection, UserMenuItem } from '../../../shared/ui/shell/shell.model';
import { AuthService } from '../../services/auth.service';
import { AuthApi } from '../../services/auth-api.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { BAYYA_PAYMENT_NUMBER } from '../../config/bayya-payment';

const PAYMENT_NUMBER = BAYYA_PAYMENT_NUMBER;

const SUPPLIER_NAV: NavSection[] = [
  {
    title: 'العمليات',
    items: [{ label: 'الطلبيات', icon: 'fa-solid fa-boxes-stacked', path: '/orders' }],
  },
  {
    title: 'المنتجات',
    items: [
      { label: 'منتجاتي', icon: 'fa-solid fa-box', path: '/products', exact: true },
      { label: 'كتالوج بيّاع', icon: 'fa-solid fa-layer-group', path: '/products/categories' },
    ],
  },
  {
    title: 'التوصيل',
    items: [
      {
        label: 'مناطق التوصيل',
        icon: 'fa-solid fa-location-dot',
        path: '/delivery-stations',
        exact: true,
      },
      {
        label: 'إضافة مناطق',
        icon: 'fa-solid fa-map-location-dot',
        path: '/delivery-stations/all',
      },
    ],
  },
  {
    title: 'المالية',
    items: [
      { label: 'المحفظة والمديونية', icon: 'fa-solid fa-wallet', path: '/account/indebtedness' },
      { label: 'التقارير', icon: 'fa-solid fa-chart-line', path: '/reports' },
    ],
  },
  {
    title: 'الحساب',
    items: [{ label: 'التقييمات', icon: 'fa-solid fa-star', path: '/account/ratings' }],
  },
];

const USER_MENU: UserMenuItem[] = [
  { id: 'profile', label: 'الملف الشخصي', icon: 'fa-solid fa-user', path: '/account/profile' },
  { id: 'ratings', label: 'التقييمات', icon: 'fa-solid fa-star', path: '/account/ratings' },
  { id: 'logout', label: 'تسجيل الخروج', icon: 'fa-solid fa-right-from-bracket', separated: true },
  { id: 'deleteAccount', label: 'حذف الحساب', icon: 'fa-solid fa-user-xmark', danger: true },
];

/** Supplier dashboard frame (sidebar + top bar) around the supplier pages. */
@Component({
  selector: 'app-main-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ShellComponent],
  template: `
    <app-shell
      brandTitle="بيّاع"
      brandSubtitle="لوحة الموردين"
      storageKey="supplier.sidebarCollapsed"
      [nav]="nav"
      [user]="shellUser()"
      [userMenu]="userMenu"
      (menuAction)="onMenuAction($event)"
    >
      <div shell-sidebar-footer class="pay-card">
        <p class="pay-card__label">
          <i class="fa-solid fa-hand-holding-dollar" aria-hidden="true"></i>
          ادفع لبيّاع
        </p>
        <button
          type="button"
          class="pay-card__number"
          (click)="copyPaymentNumber()"
          title="نسخ الرقم"
        >
          <span class="ui-num">{{ paymentNumber }}</span>
          <i
            class="fa-solid"
            [class.fa-copy]="!copied()"
            [class.fa-check]="copied()"
            aria-hidden="true"
          ></i>
        </button>
        <p class="pay-card__hint">انستاباي · فودافون كاش (للدفع فقط)</p>
      </div>

      <router-outlet />
    </app-shell>
  `,
  styles: `
    .pay-card {
      padding: 14px;
      border-radius: var(--r-md);
      background: linear-gradient(145deg, rgba(59, 108, 240, 0.25), rgba(59, 108, 240, 0.06));
      border: 1px solid rgba(147, 180, 251, 0.18);
    }
    .pay-card__label {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 8px;
      color: #fff;
      font-size: var(--fs-sm);
      font-weight: 600;
    }
    .pay-card__number {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 8px 12px;
      border: 1px dashed rgba(255, 255, 255, 0.25);
      border-radius: var(--r-sm);
      background: rgba(7, 13, 28, 0.35);
      color: #fff;
      font: inherit;
      font-size: var(--fs-md);
      font-weight: 700;
      letter-spacing: 0.05em;
      cursor: pointer;
      transition:
        background var(--t-fast),
        border-color var(--t-fast);
    }
    .pay-card__number:hover {
      background: rgba(7, 13, 28, 0.6);
      border-color: var(--c-primary-300);
    }
    .pay-card__number i {
      font-size: 0.85rem;
      color: var(--c-primary-300);
    }
    .pay-card__hint {
      margin: 8px 0 0;
      font-size: 11px;
      color: #8b9abb;
    }
  `,
})
export class MainLayoutComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly authApi = inject(AuthApi);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly nav = SUPPLIER_NAV;
  protected readonly userMenu = USER_MENU;
  protected readonly paymentNumber = PAYMENT_NUMBER;
  protected readonly copied = signal(false);

  protected readonly shellUser = computed(() => {
    const user = this.authService.user();
    return user ? { name: user.name, subtitle: user.phoneNumber || user.email } : null;
  });

  protected onMenuAction(id: string): void {
    if (id === 'logout') this.logout();
    else if (id === 'deleteAccount') this.deleteAccount();
  }

  protected copyPaymentNumber(): void {
    navigator.clipboard?.writeText(PAYMENT_NUMBER).then(
      () => {
        this.copied.set(true);
        this.toast.success('تم نسخ رقم الدفع');
        setTimeout(() => this.copied.set(false), 2000);
      },
      () => this.toast.info(`رقم الدفع: ${PAYMENT_NUMBER}`),
    );
  }

  private logout(): void {
    this.confirmDialog
      .ask({ message: 'هل تريد تسجيل الخروج؟', confirmText: 'تسجيل الخروج', danger: true })
      .pipe(filter(Boolean))
      .subscribe(() => this.endSession());
  }

  private deleteAccount(): void {
    this.confirmDialog
      .ask({
        title: 'حذف الحساب',
        message: 'هل أنت متأكد من حذف حسابك نهائيًا؟',
        note: 'هذا الإجراء لا يمكن التراجع عنه.',
        confirmText: 'حذف الحساب',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.authApi.deleteMyAccount()),
      )
      .subscribe({
        next: (response) => {
          this.toast.success(response?.message || 'تم حذف الحساب بنجاح');
          this.endSession();
        },
        error: (err) => this.toast.error(err.message || 'فشل حذف الحساب، حاول مرة أخرى لاحقًا'),
      });
  }

  private endSession(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
