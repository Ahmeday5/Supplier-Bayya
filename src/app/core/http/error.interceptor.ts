import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { getErrorMessages, toApiError } from './api-error';

/**
 * Converts every failed HTTP response into an ApiError with a user-facing
 * Arabic message, so services and components never map status codes themselves.
 * Per-request wording can be customized with `withErrorMessages(...)`.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) =>
      throwError(() =>
        error instanceof HttpErrorResponse
          ? toApiError(error, getErrorMessages(req.context))
          : error,
      ),
    ),
  );
