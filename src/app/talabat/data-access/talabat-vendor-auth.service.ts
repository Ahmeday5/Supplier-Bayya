import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { generateOtpCode, OTP_SENDER } from '../core/otp-sender';
import { publicContext, TALABAT_API, unwrap, vendorContext } from '../core/talabat-http';
import {
  ApiEnvelope,
  MessageResponse,
  VendorDto,
  VendorRegisterBody,
  VendorStatsDto,
} from '../models/talabat.models';

/** Phone + OTP auth, profile and stats of the store owner. */
@Injectable({ providedIn: 'root' })
export class TalabatVendorAuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(TALABAT_API);
  private readonly otpSender = inject(OTP_SENDER);
  private readonly toast = inject(ToastService);

  /** Generates a code, delivers it to the phone, then registers it with the server. */
  sendOtp(phoneNumber: string): Observable<MessageResponse> {
    const otpCode = generateOtpCode();
    return this.otpSender.send(phoneNumber, otpCode).pipe(
      switchMap(() =>
        this.http.post<MessageResponse>(
          `${this.api}/Otp/save`,
          { phoneNumber, otpCode },
          { context: publicContext() },
        ),
      ),
      // Debug mode (see environment.otpDebug): show exactly what the server answered.
      tap((res) => {
        if (environment.otpDebug) {
          this.toast.info(`ردّ السيرفر على Otp/save: ${describeResponse(res)}`, 20000);
        }
      }),
    );
  }

  /** 400 = invalid or expired code. */
  verifyOtp(otp: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.api}/Otp/verify`,
      { otp },
      { context: publicContext() },
    );
  }

  /** Creates an INACTIVE account (an admin must activate it). */
  register(body: VendorRegisterBody): Observable<VendorDto> {
    return this.http
      .post<ApiEnvelope<VendorDto>>(`${this.api}/TalabatVendor/register`, body, {
        context: publicContext(),
      })
      .pipe(unwrap());
  }

  /** 401 + "حسابك غير نشط" → account not activated yet. */
  login(phoneNumber: string): Observable<VendorDto> {
    return this.http
      .post<ApiEnvelope<VendorDto>>(
        `${this.api}/TalabatVendor/login`,
        { phoneNumber, rememberMe: false },
        { context: publicContext() },
      )
      .pipe(unwrap());
  }

  getProfile(): Observable<VendorDto> {
    return this.http
      .get<ApiEnvelope<VendorDto>>(`${this.api}/TalabatVendor/profile`, {
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  getStats(): Observable<VendorStatsDto> {
    return this.http
      .get<ApiEnvelope<VendorStatsDto>>(`${this.api}/TalabatVendor/stats`, {
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  /** For FCM web push (optional — not wired yet). */
  updateDeviceToken(deviceToken: string): Observable<MessageResponse> {
    return this.http.put<MessageResponse>(
      `${this.api}/TalabatVendor/deviceToken`,
      { deviceToken },
      { context: vendorContext() },
    );
  }
}

/** Short readable form of an API response for the debug toast. */
function describeResponse(res: unknown): string {
  if (res === null || res === undefined || res === '') return '(بدون محتوى)';
  const text = typeof res === 'string' ? res : JSON.stringify(res);
  return text.length > 300 ? text.slice(0, 300) + '…' : text;
}
