import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AUTH_SESSION } from '../http/auth-session';

/**
 * Adds the Bearer token of the request's session (see AUTH_SESSION) and reacts to
 * auth failures: 401 → that session logs out; 403 → "not allowed" (never a logout).
 *
 * Tokens are only ever sent to our own API — never to third-party URLs (maps, CDNs...).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionToken = req.context.get(AUTH_SESSION);
  if (!sessionToken || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const session = inject(sessionToken);
  const token = session.getToken();
  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) session.onUnauthorized();
        else if (error.status === 403) session.onForbidden?.();
      }
      return throwError(() => error);
    }),
  );
};
