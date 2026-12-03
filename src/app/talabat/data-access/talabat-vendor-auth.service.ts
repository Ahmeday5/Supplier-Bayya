import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap } from 'rxjs';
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

  /**
   * Generates a code, registers it with the server, and only then delivers it to
   * the phone — so a failed save (e.g. a timeout) never shows a code that login
   * would reject; the error is shown instead.
   */
  sendOtp(phoneNumber: string): Observable<MessageResponse> {
    const otpCode = generateOtpCode();
    return this.http
      .post<MessageResponse>(
        `${this.api}/Otp/save`,
        { phoneNumber, otpCode },
        { context: publicContext() },
      )
      .pipe(switchMap((res) => this.otpSender.send(phoneNumber, otpCode).pipe(map(() => res))));
  }

  /**
   * Creates an INACTIVE account (an admin must activate it).
   * `code` = the OTP sent to the phone; the server checks it.
   */
  register(body: VendorRegisterBody): Observable<VendorDto> {
    return this.http
      .post<ApiEnvelope<VendorDto>>(`${this.api}/TalabatVendor/register`, body, {
        context: publicContext(),
      })
      .pipe(unwrap());
  }

  /**
   * `code` = the OTP sent to the phone; the server checks it (400 when wrong/expired).
   * 401 + "حسابك غير نشط" → account not activated yet.
   */
  login(phoneNumber: string, code: string): Observable<VendorDto> {
    return this.http
      .post<ApiEnvelope<VendorDto>>(
        `${this.api}/TalabatVendor/login`,
        { phoneNumber, code, rememberMe: false },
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
