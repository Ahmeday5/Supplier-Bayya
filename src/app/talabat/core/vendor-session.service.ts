import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthSession } from '../../core/http/auth-session';
import { VendorDto } from '../models/talabat.models';

/** Kept apart from the supplier keys so both areas can be logged in side by side. */
const TOKEN_KEY = 'talabat_vendor_token';
const VENDOR_KEY = 'talabat_vendor';

export const VENDOR_LOGIN_URL = '/talabat-vendor/login';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The logged-in store owner (TalabatVendor) and their token. */
@Injectable({ providedIn: 'root' })
export class VendorSession implements AuthSession {
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(read(TOKEN_KEY));
  private readonly _vendor = signal<VendorDto | null>(this.readVendor());

  readonly vendor = this._vendor.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());

  start(vendor: VendorDto): void {
    if (!vendor.token) throw new Error('لم يتم استلام رمز الدخول من الخادم');
    const { token, ...profile } = vendor;
    this._token.set(token);
    this._vendor.set(profile);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(VENDOR_KEY, JSON.stringify(profile));
    } catch {
      /* storage unavailable → session lasts for this tab only */
    }
  }

  updateProfile(vendor: VendorDto): void {
    // The token is kept separately; never store it inside the profile.
    const profile: VendorDto = { ...vendor, token: undefined };
    this._vendor.set(profile);
    try {
      localStorage.setItem(VENDOR_KEY, JSON.stringify(profile));
    } catch {
      /* ignore */
    }
  }

  end(): void {
    this._token.set(null);
    this._vendor.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(VENDOR_KEY);
    } catch {
      /* ignore */
    }
  }

  // ── AuthSession (used by the auth interceptor) ──
  getToken(): string | null {
    return this._token();
  }

  onUnauthorized(): void {
    this.end();
    this.router.navigate([VENDOR_LOGIN_URL], { queryParams: { expired: 1 } });
  }

  onForbidden(): void {
    this.router.navigate(['/talabat-vendor/forbidden']);
  }

  private readVendor(): VendorDto | null {
    const raw = read(VENDOR_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as VendorDto;
    } catch {
      return null;
    }
  }
}
