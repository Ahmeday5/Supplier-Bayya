import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { UserData } from '../models/auth.model';
import { authGuard, loginGuard } from '../guards/auth.guard';
import { AuthService } from './auth.service';

const USER: UserData = {
  name: 'Ahmed',
  phoneNumber: '0100',
  email: 'a@b.c',
  token: 'tkn',
};

describe('AuthService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('persists the session on login and clears it on logout', () => {
    const auth = TestBed.inject(AuthService);

    auth.login(USER);
    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.getToken()).toBe('tkn');
    expect(auth.getSavedEmail()).toBe('a@b.c');

    auth.logout();
    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.getToken()).toBeNull();
    expect(localStorage.getItem('userData')).toBeNull();
  });

  it('rejects a login response without a token', () => {
    const auth = TestBed.inject(AuthService);
    expect(() => auth.login({ ...USER, token: null })).toThrowError();
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('restores the user from storage and survives corrupted data', () => {
    localStorage.setItem('userData', JSON.stringify(USER));
    expect(TestBed.inject(AuthService).user()).toEqual(USER);

    TestBed.resetTestingModule();
    localStorage.setItem('userData', '{broken');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('userData')).toBeNull();
  });
});

describe('auth guards', () => {
  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as never, {} as never));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => localStorage.clear());

  it('authGuard redirects guests to /auth/login and lets users in', () => {
    const tree = run(authGuard) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(tree)).toBe('/auth/login');

    TestBed.inject(AuthService).login(USER);
    expect(run(authGuard)).toBeTrue();
  });

  it('loginGuard sends logged-in users to /orders', () => {
    expect(run(loginGuard)).toBeTrue();

    TestBed.inject(AuthService).login(USER);
    const tree = run(loginGuard) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(tree)).toBe('/orders');
  });
});
