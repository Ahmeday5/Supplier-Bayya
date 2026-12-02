import { HttpContext, HttpContextToken, HttpErrorResponse } from '@angular/common/http';

/**
 * Normalized error thrown by every API call (see errorInterceptor).
 * Extends Error so existing `err.message` usages keep working.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** ASP.NET validation errors per field (camelCase field → first message). */
    readonly fieldErrors: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type MessageResolver = string | ((error: HttpErrorResponse) => string);

/**
 * User-facing messages per HTTP status.
 * - `network` → status 0 (no connection / CORS)
 * - `server`  → any 5xx not listed explicitly
 * - `fallback`→ anything else
 */
export interface ErrorMessages {
  network?: MessageResolver;
  server?: MessageResolver;
  fallback?: MessageResolver;
  [status: number]: MessageResolver | undefined;
}

/** Default messages used by most supplier actions. */
export const DEFAULT_ERROR_MESSAGES: ErrorMessages = {
  network: 'مشكلة في الاتصال بالسيرفر',
  401: 'الجلسة انتهت، برجاء تسجيل الدخول مجدداً',
  403: 'ليس لديك صلاحية لتنفيذ هذا الإجراء',
  404: 'الطلب غير موجود',
  server: 'مشكلة في السيرفر، حاول بعد شوية',
  fallback: 'حدث خطأ أثناء تنفيذ العملية',
};

/** Messages used by list/fetch endpoints that previously had their own wording. */
export const FETCH_ERROR_MESSAGES: ErrorMessages = {
  network: 'فشل الاتصال بالخادم. تأكد من الإنترنت.',
  401: 'غير مصرح. يرجى تسجيل الدخول مرة أخرى.',
  403: 'ليس لديك صلاحية لعرض هذه البيانات.',
  server: 'حدث خطأ في الخادم. يرجى المحاولة لاحقاً.',
};

const ERROR_MESSAGES = new HttpContextToken<ErrorMessages>(() => DEFAULT_ERROR_MESSAGES);

/**
 * Attach custom error messages to a single request:
 * `http.get(url, { context: withErrorMessages({ 404: '...' }) })`
 * Unspecified keys fall back to `base` (DEFAULT_ERROR_MESSAGES unless given).
 */
export function withErrorMessages(
  messages: ErrorMessages,
  base: ErrorMessages = DEFAULT_ERROR_MESSAGES,
): HttpContext {
  return new HttpContext().set(ERROR_MESSAGES, { ...base, ...messages });
}

export function getErrorMessages(context: HttpContext): ErrorMessages {
  return context.get(ERROR_MESSAGES);
}

interface ServerErrorBody {
  message?: string;
  Message?: string;
  title?: string;
  errors?: Record<string, string[] | string>;
}

const camelCase = (key: string) => key.charAt(0).toLowerCase() + key.slice(1);

/** Field errors from an ASP.NET ProblemDetails body (`errors: { Price: ['...'] }`). */
export function readFieldErrors(error: HttpErrorResponse): Record<string, string> {
  const errors = (error.error as ServerErrorBody | null)?.errors;
  if (!errors || typeof errors !== 'object') return {};
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) result[camelCase(key.split('.').pop() ?? key)] = first;
  }
  return result;
}

/**
 * The server's own (already user-facing) message, if any:
 * `{ message }`, `{ Message }` (401/403), or the first validation error.
 */
export function serverMessage(error: HttpErrorResponse): string | undefined {
  const body = error.error as ServerErrorBody | string | null;
  if (typeof body === 'string') return body.length < 300 ? body || undefined : undefined;
  return body?.message || body?.Message || Object.values(readFieldErrors(error))[0] || undefined;
}

export function toApiError(error: HttpErrorResponse, messages: ErrorMessages): ApiError {
  const { status } = error;
  const resolver =
    status === 0
      ? messages.network
      : (messages[status] ?? (status >= 500 ? messages.server : undefined) ?? messages.fallback);

  const message =
    typeof resolver === 'function' ? resolver(error) : (resolver ?? 'حدث خطأ أثناء تنفيذ العملية');

  return new ApiError(status, message, readFieldErrors(error));
}
