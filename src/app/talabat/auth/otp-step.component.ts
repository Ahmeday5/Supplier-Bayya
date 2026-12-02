import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize, map, take, timer } from 'rxjs';
import { TalabatVendorAuthService } from '../data-access/talabat-vendor-auth.service';

const RESEND_AFTER_S = 60;
const CODE_LENGTH = 4;

/**
 * "We sent a code to 01xxxxxxxxx" step: sends the OTP on start, verifies it,
 * and allows re-sending after a countdown. Emits `verified` on success.
 */
@Component({
  selector: 'app-otp-step',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="otp">
      <span class="otp__icon"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>
      <h2 class="otp__title">تأكيد رقم الهاتف</h2>
      <p class="otp__text">
        أدخل الكود المكوّن من {{ length }} أرقام المرسل إلى
        <strong class="ui-num">{{ phone() }}</strong>
        <button type="button" class="otp__link" (click)="back.emit()">تغيير الرقم</button>
      </p>

      <form (ngSubmit)="verify()">
        <label class="sr-only" for="otp-code">كود التحقق</label>
        <input
          id="otp-code"
          name="code"
          class="otp__input ui-num"
          [class.is-error]="!!error()"
          [ngModel]="code()"
          (ngModelChange)="onCode($event)"
          inputmode="numeric"
          autocomplete="one-time-code"
          [maxlength]="length"
          placeholder="••••"
          [disabled]="sending()"
        />
        @if (error()) {
          <p class="ui-field__error otp__error" role="alert">{{ error() }}</p>
        }

        <button
          type="submit"
          class="ui-btn ui-btn--primary ui-btn--lg ui-btn--block"
          [class.is-loading]="verifying() || busy()"
          [disabled]="code().length !== length || sending()"
        >
          {{ submitLabel() }}
        </button>
      </form>

      <p class="otp__resend">
        @if (sending()) {
          جاري إرسال الكود…
        } @else if (countdown() > 0) {
          يمكنك إعادة الإرسال بعد <strong class="ui-num">{{ countdown() }}</strong> ثانية
        } @else {
          لم يصلك الكود؟
          <button type="button" class="otp__link" (click)="send()">إعادة الإرسال</button>
        }
      </p>
    </div>
  `,
  styles: `
    .otp {
      text-align: center;
    }
    .otp__icon {
      display: inline-grid;
      place-items: center;
      width: 64px;
      height: 64px;
      margin-bottom: 16px;
      border-radius: 20px;
      background: var(--c-primary-50);
      color: var(--c-primary-600);
      font-size: 1.6rem;
    }
    .otp__title {
      margin: 0 0 8px;
      font-size: var(--fs-xl);
      font-weight: 700;
      color: var(--c-ink-900);
    }
    .otp__text {
      margin: 0 0 24px;
      color: var(--c-muted);
      line-height: 1.9;
    }
    .otp__input {
      display: block;
      width: 100%;
      height: 64px;
      margin-bottom: 8px;
      border: 2px solid var(--c-border-strong);
      border-radius: var(--r-lg);
      font: inherit;
      font-size: 2rem;
      font-weight: 700;
      letter-spacing: 0.75em;
      text-align: center;
      text-indent: 0.75em;
      transition:
        border-color var(--t-fast),
        box-shadow var(--t-fast);
    }
    .otp__input:focus {
      outline: none;
      border-color: var(--c-primary-500);
      box-shadow: var(--sh-focus);
    }
    .otp__input.is-error {
      border-color: var(--c-danger);
      animation: shake 0.4s;
    }
    .otp__error {
      margin: 0 0 12px;
    }
    form .ui-btn {
      margin-top: 12px;
    }
    .otp__resend {
      margin: 20px 0 0;
      color: var(--c-muted);
      font-size: var(--fs-sm);
    }
    .otp__link {
      border: 0;
      background: none;
      padding: 0 4px;
      color: var(--c-primary-600);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .otp__link:hover {
      text-decoration: underline;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
    @keyframes shake {
      25% {
        transform: translateX(-6px);
      }
      75% {
        transform: translateX(6px);
      }
    }
  `,
})
export class OtpStepComponent implements OnInit {
  private readonly auth = inject(TalabatVendorAuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly phone = input.required<string>();
  readonly submitLabel = input('تأكيد');
  /** The parent is finishing (login/register) after verification. */
  readonly busy = input(false);
  readonly verified = output<void>();
  readonly back = output<void>();

  protected readonly length = CODE_LENGTH;
  protected readonly code = signal('');
  protected readonly error = signal('');
  protected readonly sending = signal(false);
  protected readonly verifying = signal(false);
  protected readonly countdown = signal(0);

  ngOnInit(): void {
    this.send();
  }

  protected send(): void {
    this.sending.set(true);
    this.error.set('');
    this.code.set('');
    this.auth
      .sendOtp(this.phone())
      .pipe(
        finalize(() => this.sending.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.startCountdown(),
        error: (err) => this.error.set(err.message),
      });
  }

  protected onCode(value: string): void {
    const digits = (value ?? '').replace(/\D/g, '').slice(0, CODE_LENGTH);
    this.code.set(digits);
    this.error.set('');
    if (digits.length === CODE_LENGTH) this.verify();
  }

  protected verify(): void {
    if (this.code().length !== CODE_LENGTH || this.verifying() || this.busy()) return;
    this.verifying.set(true);
    this.auth
      .verifyOtp(this.code())
      .pipe(
        finalize(() => this.verifying.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.verified.emit(),
        error: (err) =>
          this.error.set(err.status === 400 ? 'الكود غير صحيح أو انتهت صلاحيته' : err.message),
      });
  }

  private startCountdown(): void {
    timer(0, 1000)
      .pipe(
        take(RESEND_AFTER_S + 1),
        map((i) => RESEND_AFTER_S - i),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((s) => this.countdown.set(s));
  }
}
