import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { errorOf } from '../../shared/forms/form-errors';
import { TalabatVendorAuthService } from '../data-access/talabat-vendor-auth.service';
import { VendorSession } from '../core/vendor-session.service';
import { OtpStepComponent } from './otp-step.component';

export const EGYPT_PHONE = /^01[0125]\d{8}$/;

@Component({
  selector: 'app-vendor-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, OtpStepComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (step() === 'phone') {
      <header class="head">
        <span class="eyebrow ui-badge ui-badge--primary">
          <i class="fa-solid fa-store" aria-hidden="true"></i> أصحاب المحلات
        </span>
        <h1>تسجيل الدخول</h1>
        <p>أدخل رقم هاتفك المسجّل وسنرسل لك كود تحقق.</p>
      </header>

      @if (expired()) {
        <div class="ui-callout ui-callout--warning" style="margin-bottom: 16px">
          <i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>
          انتهت جلستك، برجاء تسجيل الدخول مرة أخرى.
        </div>
      }

      <form class="form" [formGroup]="form" (ngSubmit)="next()">
        <div class="ui-field">
          <label class="ui-field__label" for="phone">رقم الهاتف</label>
          <div class="ui-input-icon">
            <i class="fa-solid fa-mobile-screen" aria-hidden="true"></i>
            <input
              id="phone"
              class="ui-input phone"
              formControlName="phoneNumber"
              inputmode="tel"
              autocomplete="tel"
              placeholder="01xxxxxxxxx"
              maxlength="11"
            />
          </div>
          @if (errorOf(form.controls.phoneNumber); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </div>

        @if (error()) {
          <div class="ui-callout ui-callout--danger" role="alert">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ error() }}
          </div>
        }

        <button type="submit" class="ui-btn ui-btn--primary ui-btn--lg ui-btn--block">
          إرسال كود التحقق
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        </button>
      </form>

      <p class="foot">ليس لديك حساب؟ <a routerLink="/talabat-vendor/register">سجّل محلك الآن</a></p>
    } @else {
      <app-otp-step
        [phone]="form.controls.phoneNumber.value"
        submitLabel="تسجيل الدخول"
        [busy]="loggingIn()"
        (verified)="login($event)"
        (back)="step.set('phone')"
      />
      @if (error()) {
        <div class="ui-callout ui-callout--danger" role="alert" style="margin-top: 16px">
          <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ error() }}
        </div>
      }
    }
  `,
  styleUrl: './auth-page.scss',
})
export class VendorLoginPage {
  private readonly auth = inject(TalabatVendorAuthService);
  private readonly session = inject(VendorSession);
  private readonly router = inject(Router);

  /** Query params (bound by withComponentInputBinding). */
  readonly expired = input<string>();
  readonly returnUrl = input<string>();

  protected readonly errorOf = errorOf;
  protected readonly step = signal<'phone' | 'otp'>('phone');
  protected readonly loggingIn = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    phoneNumber: ['', [Validators.required, Validators.pattern(EGYPT_PHONE)]],
  });

  protected next(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.step.set('otp');
  }

  protected login(code: string): void {
    this.loggingIn.set(true);
    this.error.set('');
    this.auth
      .login(this.form.controls.phoneNumber.value, code)
      .pipe(finalize(() => this.loggingIn.set(false)))
      .subscribe({
        next: (vendor) => {
          try {
            this.session.start(vendor);
          } catch (e) {
            this.error.set(e instanceof Error ? e.message : 'تعذّر تسجيل الدخول');
            return;
          }
          const target = this.returnUrl()?.startsWith('/talabat-vendor')
            ? this.returnUrl()!
            : '/talabat-vendor/dashboard';
          this.router.navigateByUrl(target);
        },
        error: (err: unknown) => {
          // 401 here = the account exists but isn't activated by the admin yet.
          if (err instanceof ApiError && err.status === 401) {
            this.router.navigate(['/talabat-vendor/pending-activation'], {
              state: { message: err.message },
            });
            return;
          }
          this.error.set(err instanceof Error ? err.message : 'تعذّر تسجيل الدخول');
        },
      });
  }
}
