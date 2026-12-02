import { computed, DestroyRef, inject, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, Observable, of, Subject, switchMap, tap } from 'rxjs';
import { PagedResponse } from '../models/paged-response.model';

/*
 * Small signal-based loaders for Angular 18 (the built-in `resource()/rxResource()` need 19+).
 * They give every page the same loading / error / data handling:
 *
 *   readonly profile = remoteData(() => this.api.getMyProfile());
 *   @if (profile.loading()) {...} @else if (profile.value(); as p) {...}
 *
 * Must be created in an injection context (a field initializer or constructor).
 * A new request cancels the previous one (switchMap), and everything is torn down
 * with the component.
 */

export interface RemoteDataOptions {
  /** Start loading immediately (default: true). */
  immediate?: boolean;
  /** Message used when the error has none. */
  errorMessage?: string;
  /** Extra side effect on failure (e.g. show a toast). */
  onError?: (message: string) => void;
}

export interface RemoteData<T> {
  readonly value: Signal<T | undefined>;
  readonly loading: Signal<boolean>;
  readonly error: Signal<string | null>;
  /** Re-run the request. */
  reload(): void;
  /** Replace the loaded value locally (e.g. after a delete) without a request. */
  set(value: T | undefined): void;
  update(fn: (value: T | undefined) => T | undefined): void;
}

type Outcome<T> = { ok: true; value: T } | { ok: false; message: string };

export function remoteData<T>(
  request: () => Observable<T>,
  options: RemoteDataOptions = {},
): RemoteData<T> {
  const destroyRef = inject(DestroyRef);
  const value = signal<T | undefined>(undefined);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const trigger = new Subject<void>();

  trigger
    .pipe(
      tap(() => {
        loading.set(true);
        error.set(null);
      }),
      switchMap(() =>
        request().pipe(
          map((v): Outcome<T> => ({ ok: true, value: v })),
          catchError((err) =>
            of<Outcome<T>>({
              ok: false,
              message: err?.message || options.errorMessage || 'حدث خطأ أثناء التحميل',
            }),
          ),
        ),
      ),
      takeUntilDestroyed(destroyRef),
    )
    .subscribe((outcome) => {
      if (outcome.ok) {
        value.set(outcome.value);
      } else {
        error.set(outcome.message);
        options.onError?.(outcome.message);
      }
      loading.set(false);
    });

  if (options.immediate !== false) trigger.next();

  return {
    value: value.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    reload: () => trigger.next(),
    set: (v) => value.set(v),
    update: (fn) => value.update(fn),
  };
}

export interface PagedData<T> {
  readonly items: Signal<T[]>;
  readonly page: Signal<number>;
  readonly totalPages: Signal<number>;
  readonly totalItems: Signal<number>;
  readonly loading: Signal<boolean>;
  /** Nothing loaded yet → show a skeleton. */
  readonly initialLoading: Signal<boolean>;
  /** Reloading while data is already shown → keep it visible, show a thin progress bar. */
  readonly refreshing: Signal<boolean>;
  readonly error: Signal<string | null>;
  /** Load a specific page. */
  load(page: number): void;
  /** Reload the current page. */
  reload(): void;
  /** Change the loaded items locally (e.g. after a toggle) without a request. */
  updateItems(fn: (items: T[]) => T[]): void;
}

/** remoteData() for paginated endpoints. Call `load(1)` (or use immediate) to start. */
export function pagedData<T>(
  request: (page: number) => Observable<PagedResponse<T>>,
  options: RemoteDataOptions = {},
): PagedData<T> {
  const page = signal(1);
  const data = remoteData(() => request(page()), options);

  return {
    items: computed(() => data.value()?.items ?? []),
    page: page.asReadonly(),
    totalPages: computed(() => data.value()?.totalPages ?? 0),
    totalItems: computed(() => data.value()?.totalItems ?? 0),
    loading: data.loading,
    initialLoading: computed(() => data.loading() && data.value() === undefined),
    refreshing: computed(() => data.loading() && data.value() !== undefined),
    error: data.error,
    load: (p: number) => {
      page.set(p);
      data.reload();
    },
    reload: data.reload,
    updateItems: (fn) => data.update((res) => (res ? { ...res, items: fn(res.items) } : res)),
  };
}
