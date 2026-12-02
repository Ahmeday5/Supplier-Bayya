import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { UserData } from '../models/auth.model';
import type { AuthSession } from '../http/auth-session';

const STORAGE_KEYS = {
  user: 'userData',
  token: 'token',
  savedEmail: 'savedEmail',
} as const;

/** Supplier session (logged-in user + token), persisted in localStorage. */
@Injectable({ providedIn: 'root' })
export class AuthService implements AuthSession {
  private readonly router = inject(Router);
  private readonly _user = signal<UserData | null>(this.readStoredUser());

  /** The logged-in user, or null. */
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);

  login(user: UserData): void {
    if (!user.token) {
      throw new Error('توكن غير صالح');
    }

    this._user.set(user);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.token, user.token);

    if (user.email) {
      localStorage.setItem(STORAGE_KEYS.savedEmail, user.email);
    }
  }

  logout(): void {
    this._user.set(null);
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.savedEmail);
  }

  /** Called by the auth interceptor on 401. */
  onUnauthorized(): void {
    this.logout();
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.token);
  }

  getSavedEmail(): string | null {
    return localStorage.getItem(STORAGE_KEYS.savedEmail);
  }

  private readStoredUser(): UserData | null {
    const stored = localStorage.getItem(STORAGE_KEYS.user);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as UserData;
    } catch {
      // Corrupted storage → start logged out.
      localStorage.removeItem(STORAGE_KEYS.user);
      localStorage.removeItem(STORAGE_KEYS.token);
      return null;
    }
  }
}
