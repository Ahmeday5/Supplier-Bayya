import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'danger' | 'info' | 'warning';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
  /** Lifetime in ms (drives the progress bar). */
  duration: number;
}

const DEFAULT_DURATION: Record<ToastType, number> = {
  success: 3500,
  info: 4000,
  warning: 5000,
  danger: 5000,
};

/** At most this many toasts are visible; older ones are dropped. */
const MAX_VISIBLE = 4;

/**
 * App-wide transient notifications (rendered by <app-toast-container> in AppComponent).
 * Use for action feedback (saved / deleted / failed). Page load errors stay inline in the page.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  success(message: string, duration?: number): void {
    this.show('success', message, duration);
  }

  error(message: string, duration?: number): void {
    this.show('danger', message, duration);
  }

  warning(message: string, duration?: number): void {
    this.show('warning', message, duration);
  }

  info(message: string, duration?: number): void {
    this.show('info', message, duration);
  }

  dismiss(id: number): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: ToastType, message: string, duration = DEFAULT_DURATION[type]): void {
    const id = ++this.nextId;
    this._toasts.update((list) => [...list, { id, type, message, duration }].slice(-MAX_VISIBLE));
    setTimeout(() => this.dismiss(id), duration);
  }
}
