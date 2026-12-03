import { InjectionToken } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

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

/**
 * Test mode (environment.otpDebug) while no SMS provider is wired: delivers
 * nothing and shows nothing — the tester types the fixed test code (000000).
 */
class DebugOtpSender implements OtpSender {
  send(): Observable<void> {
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
  factory: () => (environment.otpDebug ? new DebugOtpSender() : new UnconfiguredOtpSender()),
});

/** Cryptographically random 6-digit code. */
export function generateOtpCode(): string {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return String(n % 1000000).padStart(6, '0');
}
