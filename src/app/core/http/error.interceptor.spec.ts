import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiError, DEFAULT_ERROR_MESSAGES, toApiError, withErrorMessages } from './api-error';
import { errorInterceptor } from './error.interceptor';

describe('toApiError', () => {
  const error = (status: number) => new HttpErrorResponse({ status });

  it('maps status 0 to the network message', () => {
    expect(toApiError(error(0), DEFAULT_ERROR_MESSAGES).message).toBe(
      DEFAULT_ERROR_MESSAGES.network as string,
    );
  });

  it('prefers an explicit status over the 5xx "server" message', () => {
    const e = toApiError(error(503), { 503: 'maintenance', server: 'server' });
    expect(e.message).toBe('maintenance');
    expect(toApiError(error(500), { server: 'server' }).message).toBe('server');
  });

  it('uses the fallback for unknown statuses and supports function resolvers', () => {
    expect(toApiError(error(418), { fallback: 'fallback' }).message).toBe('fallback');
    expect(toApiError(error(400), { 400: (e) => `bad ${e.status}` }).message).toBe('bad 400');
  });

  it('returns an ApiError carrying the status', () => {
    const e = toApiError(error(404), DEFAULT_ERROR_MESSAGES);
    expect(e).toEqual(jasmine.any(ApiError));
    expect(e.status).toBe(404);
  });
});

describe('errorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('turns HTTP failures into ApiError with the default message', () => {
    let caught: unknown;
    http.get('/x').subscribe({ error: (e) => (caught = e) });
    backend.expectOne('/x').flush(null, { status: 404, statusText: 'Not Found' });

    expect(caught).toEqual(jasmine.any(ApiError));
    expect((caught as ApiError).message).toBe(DEFAULT_ERROR_MESSAGES[404] as string);
  });

  it('uses per-request messages from withErrorMessages()', () => {
    let caught: ApiError | undefined;
    http
      .get('/x', { context: withErrorMessages({ 404: 'المنتج غير موجود' }) })
      .subscribe({ error: (e) => (caught = e) });
    backend.expectOne('/x').flush(null, { status: 404, statusText: 'Not Found' });

    expect(caught?.message).toBe('المنتج غير موجود');
  });
});
