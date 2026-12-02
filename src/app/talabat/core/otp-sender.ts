import { inject, InjectionToken } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ToastService } from '../../shared/ui/toast/toast.service';

/**
 * Delivers an OTP code to a phone number (SMS / WhatsApp).
 *
 * The Talabat flow has the CLIENT generate the code, send it through the SMS
 * provider, then save it with `api/Otp/save`. The provider used by the mobile apps
 * isn't part of this project yet, so it is pluggable: provide OTP_SENDER with the
 * real implementation once its API/credentials are known (ideally a backend proxy,
 * never a provider secret shipped in the browser).
 */
export interface OtpSender {
  send(phoneNumber: string, code: string): Observable<void>;
}

/** Shows the code on screen while no SMS provider is wired (environment.otpDebug). */
class DebugOtpSender implements OtpSender {
  constructor(private readonly toast: ToastService) {}

  send(_phone: string, code: string): Observable<void> {
    this.toast.info(`(وضع الاختبار) كود التحقق: ${code}`, 15000);
    return of(undefined);
  }
}

class UnconfiguredOtpSender implements OtpSender {
  send(): Observable<void> {
    return throwError(
      () => new Error('خدمة إرسال رسائل التحقق غير مفعّلة حاليًا، برجاء التواصل مع الدعم'),
    );
  }
}

export const OTP_SENDER = new InjectionToken<OtpSender>('OTP_SENDER', {
  providedIn: 'root',
  factory: () =>
    environment.otpDebug ? new DebugOtpSender(inject(ToastService)) : new UnconfiguredOtpSender(),
});

/** Cryptographically random 4-digit code. */
export function generateOtpCode(): string {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return String(n % 10000).padStart(4, '0');
}
