import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { applyServerErrors, errorOf } from '../../shared/forms/form-errors';
import { TalabatVendorAuthService } from '../data-access/talabat-vendor-auth.service';
import { OtpStepComponent } from './otp-step.component';
import { EGYPT_PHONE } from './vendor-login.page';

@Component({
  selector: 'app-vendor-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, OtpStepComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (step() === 'details') {
      <header class="head">
        <span class="eyebrow ui-badge ui-badge--primary">
          <i class="fa-solid fa-rocket" aria-hidden="true"></i> انضم لبيّاع طلبات
        </span>
        <h1>إنشاء حساب صاحب محل</h1>
        <p>سجّل بياناتك، وبعد تفعيل الحساب من الإدارة تقدر تضيف محلاتك وتستقبل الطلبات.</p>
      </header>

      <form class="form" [formGroup]="form" (ngSubmit)="next()">
        <div class="ui-field">
          <label class="ui-field__label" for="fullName"
            >الاسم بالكامل <span class="req">*</span></label
          >
          <input id="fullName" class="ui-input" formControlName="fullName" autocomplete="name" />
          @if (errorOf(form.controls.fullName); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </div>

        <div class="ui-field">
          <label class="ui-field__label" for="regPhone"
            >رقم الهاتف <span class="req">*</span></label
          >
          <input
            id="regPhone"
            class="ui-input phone"
            formControlName="phoneNumber"
            inputmode="tel"
            autocomplete="tel"
            placeholder="01xxxxxxxxx"
            maxlength="11"
          />
          @if (errorOf(form.controls.phoneNumber); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </div>

        <div class="ui-field">
          <label class="ui-field__label" for="email">البريد الإلكتروني (اختياري)</label>
          <input
            id="email"
            type="email"
            class="ui-input phone"
            formControlName="email"
            autocomplete="email"
          />
          @if (errorOf(form.controls.email); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </div>

        @if (error()) {
          <div class="ui-callout ui-callout--danger" role="alert">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ error() }}
          </div>
        }

        <button type="submit" class="ui-btn ui-btn--primary ui-btn--lg ui-btn--block">
          متابعة وتأكيد الرقم
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        </button>
      </form>

      <p class="foot">لديك حساب بالفعل؟ <a routerLink="/talabat-vendor/login">تسجيل الدخول</a></p>
    } @else {
      <app-otp-step
        [phone]="form.controls.phoneNumber.value"
        submitLabel="إنشاء الحساب"
        [busy]="registering()"
        (verified)="register($event)"
        (back)="step.set('details')"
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
export class VendorRegisterPage {
  private readonly auth = inject(TalabatVendorAuthService);
  private readonly router = inject(Router);

  protected readonly errorOf = errorOf;
  protected readonly step = signal<'details' | 'otp'>('details');
  protected readonly registering = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: ['', [Validators.required, Validators.maxLength(200)]],
    phoneNumber: ['', [Validators.required, Validators.pattern(EGYPT_PHONE)]],
    email: ['', [Validators.email, Validators.maxLength(200)]],
  });

  protected next(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.step.set('otp');
  }

  protected register(code: string): void {
    const { fullName, phoneNumber, email } = this.form.getRawValue();
    this.registering.set(true);
    this.error.set('');
    this.auth
      .register({ fullName: fullName.trim(), phoneNumber, email: email.trim() || undefined, code })
      .pipe(finalize(() => this.registering.set(false)))
      .subscribe({
        next: () =>
          this.router.navigate(['/talabat-vendor/pending-activation'], {
            state: { registered: true },
          }),
        error: (err) => {
          // Field errors (e.g. phone already used) go back to the form; anything
          // else (e.g. a wrong code) stays on the code step with the server's message.
          if (applyServerErrors(this.form, err)) this.step.set('details');
          else this.error.set(err.message);
        },
      });
  }
}
