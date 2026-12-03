import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { InjectionToken } from '@angular/core';
import { map, OperatorFunction } from 'rxjs';
import { environment } from '../../../environments/environment';
import { withSession } from '../../core/http/auth-session';
import { ErrorMessages, serverMessage, withErrorMessages } from '../../core/http/api-error';
import { ApiEnvelope } from '../models/talabat.models';
import { VendorSession } from './vendor-session.service';

/** "<apiUrl>/api" — all Talabat routes are relative to it. */
export const TALABAT_API = new InjectionToken<string>('TALABAT_API', {
  providedIn: 'root',
  factory: () => `${environment.apiUrl}/api`,
});

const withServer =
  (fallback: string) =>
  (error: HttpErrorResponse): string =>
    serverMessage(error) ?? fallback;

/**
 * Talabat business errors carry an Arabic `message` meant for the user,
 * so it is shown as-is; generic wording is only a fallback.
 */
export const TALABAT_ERROR_MESSAGES: ErrorMessages = {
  network: 'تعذّر الاتصال بالخادم، تأكد من الإنترنت وحاول مرة أخرى',
  401: withServer('انتهت الجلسة، برجاء تسجيل الدخول مرة أخرى'),
  403: 'غير مسموح لك بتنفيذ هذا الإجراء',
  server: 'مشكلة في الخادم، حاول بعد قليل',
  fallback: withServer('حدث خطأ أثناء تنفيذ العملية'),
};

/** Context for requests made by the logged-in store owner. */
export function vendorContext(): HttpContext {
  return withSession(VendorSession, withErrorMessages({}, TALABAT_ERROR_MESSAGES));
}

/** Context for public endpoints (OTP, register, login): no token, no auto-logout. */
export function publicContext(): HttpContext {
  return withSession(null, withErrorMessages({}, TALABAT_ERROR_MESSAGES));
}

function isEnvelope<T>(res: unknown): res is ApiEnvelope<T> {
  return !!res && typeof res === 'object' && !Array.isArray(res) && 'data' in res;
}

/**
 * `{ message, data }` → `data`. Tolerates endpoints that answer with the bare
 * payload (e.g. a plain array) instead of the envelope.
 */
export function unwrap<T>(): OperatorFunction<ApiEnvelope<T>, T> {
  return map((res) => (isEnvelope<T>(res) ? res.data : (res as unknown as T)));
}

/**
 * Like unwrap(), but a missing payload is an error carrying the server's message —
 * used on create, so a failed save is never shown as a success.
 */
export function unwrapRequired<T>(): OperatorFunction<ApiEnvelope<T>, T> {
  return map((res) => {
    const data = isEnvelope<T>(res) ? res.data : (res as unknown as T);
    if (data === null || data === undefined) {
      const message = (res as { message?: string } | null)?.message;
      throw new Error(message || 'لم يتم الحفظ: استجابة غير متوقعة من الخادم');
    }
    return data;
  });
}

type FormScalar = string | number | boolean | File | null | undefined;
export type FormValue = FormScalar | readonly (string | number)[];

/**
 * Builds multipart form-data with the exact (PascalCase) field names the API expects.
 * Skips null/undefined/'' so optional fields — and unchanged images — are omitted.
 * An array repeats the field once per item (an empty array sends nothing).
 * Numbers use a dot decimal separator; booleans are "true"/"false".
 */
export function toFormData(fields: Record<string, FormValue>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      for (const item of value) data.append(key, String(item));
    } else if (value instanceof File) data.append(key, value, value.name);
    else data.append(key, String(value));
  }
  return data;
}
