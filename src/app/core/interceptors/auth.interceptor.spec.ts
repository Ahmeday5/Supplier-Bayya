import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthSession, withSession } from '../http/auth-session';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

@Injectable()
class OtherSession implements AuthSession {
  getToken = () => 'other-token';
  onUnauthorized = jasmine.createSpy('otherUnauthorized');
}

describe('authInterceptor', () => {
  const API = `${environment.apiUrl}/api/Supplier/x`;
  let http: HttpClient;
  let backend: HttpTestingController;
  let supplier: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    supplier = jasmine.createSpyObj<AuthService>('AuthService', ['getToken', 'onUnauthorized']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: supplier },
        OtherSession,
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('adds the supplier token to API requests by default', () => {
    supplier.getToken.and.returnValue('abc');
    http.get(API).subscribe();
    const req = backend.expectOne(API);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    req.flush({});
  });

  it('never sends a token to third-party URLs', () => {
    supplier.getToken.and.returnValue('abc');
    http.get('https://maps.example.com/search').subscribe();
    const req = backend.expectOne('https://maps.example.com/search');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush([]);
  });

  it('uses the session chosen by the request context', () => {
    http.get(API, { context: withSession(OtherSession) }).subscribe();
    const req = backend.expectOne(API);
    expect(req.request.headers.get('Authorization')).toBe('Bearer other-token');
    req.flush({});
  });

  it('sends public requests without a token and ignores their 401', () => {
    supplier.getToken.and.returnValue('abc');
    http.post(API, {}, { context: withSession(null) }).subscribe({ error: () => undefined });
    const req = backend.expectOne(API);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(supplier.onUnauthorized).not.toHaveBeenCalled();
  });

  it('lets only the owning session handle a 401', () => {
    http.get(API, { context: withSession(OtherSession) }).subscribe({ error: () => undefined });
    backend.expectOne(API).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(TestBed.inject(OtherSession).onUnauthorized).toHaveBeenCalled();
    expect(supplier.onUnauthorized).not.toHaveBeenCalled();
  });

  it('does NOT log out on 403 (forbidden ≠ expired session)', () => {
    supplier.getToken.and.returnValue('abc');
    http.get(API).subscribe({ error: () => undefined });
    backend.expectOne(API).flush(null, { status: 403, statusText: 'Forbidden' });
    expect(supplier.onUnauthorized).not.toHaveBeenCalled();
  });
});
