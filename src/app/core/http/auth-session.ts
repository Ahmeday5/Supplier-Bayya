import { HttpContext, HttpContextToken } from '@angular/common/http';
import { ProviderToken } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * A logged-in area of the app (supplier, Talabat vendor, ...). Each area keeps its
 * own token, so one browser can be logged into several areas without mixing them.
 */
export interface AuthSession {
  getToken(): string | null;
  /** 401: the session is no longer valid → log out and go to that area's login. */
  onUnauthorized(): void;
  /** 403: the token is valid but not allowed here (optional; default: just show the error). */
  onForbidden?(): void;
}

/**
 * Which session authenticates a request. Default: the supplier session.
 * `null` = public request (no token, no 401 handling) — e.g. login / OTP.
 */
export const AUTH_SESSION = new HttpContextToken<ProviderToken<AuthSession> | null>(
  () => AuthService,
);

/** `http.get(url, { context: withSession(VendorSession) })` */
export function withSession(
  session: ProviderToken<AuthSession> | null,
  context = new HttpContext(),
): HttpContext {
  return context.set(AUTH_SESSION, session);
}
