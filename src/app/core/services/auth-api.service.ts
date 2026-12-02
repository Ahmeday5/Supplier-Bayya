import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { withErrorMessages } from '../http/api-error';
import { SUPPLIER_API_URL } from '../http/api-url.token';
import { LoginCredentials, LoginResponse } from '../models/auth.model';

/**
 * Session-level endpoints (login / delete account).
 * Lives in core because the shell (sidebar) needs it, not a single feature.
 */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(SUPPLIER_API_URL);

  login(credentials: LoginCredentials): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, credentials, {
      context: withErrorMessages(
        {
          network: 'فشل الاتصال بالخادم. تحقق من الشبكة.',
          400: (e) => e.error?.message || 'بيانات الإدخال غير صحيحة.',
          401: 'رقم الهاتف غير صحيح',
          503: 'الخادم غير متاح حاليًا. حاول لاحقًا.',
          fallback: 'حدث خطأ غير معروف',
        },
        {},
      ),
    });
  }

  deleteMyAccount(): Observable<{ message?: string } | null> {
    return this.http.post<{ message?: string } | null>(`${this.baseUrl}/DeleteMyAccount`, null);
  }
}
