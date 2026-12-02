import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';

export interface ConfirmOptions {
  message: string;
  title?: string;
  confirmText?: string;
  cancelText?: string;
  /** Secondary explanation under the question (e.g. consequences). */
  note?: string;
  /** Red confirm button for destructive actions (delete, logout, ...). */
  danger?: boolean;
}

export interface ConfirmRequest extends ConfirmOptions {
  resolve(result: boolean): void;
}

/**
 * Promise-free replacement for window.confirm():
 *
 *   this.confirmDialog.ask('هل تريد حذف المنتج؟')
 *     .pipe(filter(Boolean), switchMap(() => this.api.delete(id)))
 *     .subscribe(...)
 *
 * Rendered by <app-confirm-dialog> in AppComponent.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly _current = signal<ConfirmRequest | null>(null);
  readonly current = this._current.asReadonly();

  ask(options: ConfirmOptions | string): Observable<boolean> {
    const opts = typeof options === 'string' ? { message: options } : options;

    return new Observable<boolean>((subscriber) => {
      // Only one dialog at a time: a new question cancels the previous one.
      this._current()?.resolve(false);

      const request: ConfirmRequest = {
        ...opts,
        resolve: (result) => {
          if (this._current() === request) this._current.set(null);
          subscriber.next(result);
          subscriber.complete();
        },
      };
      this._current.set(request);

      // If the caller unsubscribes (e.g. page destroyed) close the dialog.
      return () => {
        if (this._current() === request) this._current.set(null);
      };
    });
  }
}
