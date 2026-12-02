import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';

type QueryValue = string | number;

export interface QueryState<T extends Record<string, QueryValue>> {
  /** Current values (URL value, or the default when absent/invalid). */
  readonly value: Signal<T>;
  /** Update some keys; values equal to their default are removed from the URL. */
  set(patch: Partial<T>): void;
}

/**
 * Page state (filters, search, page...) kept in the URL query string, so it
 * survives refresh, back/forward and can be shared as a link.
 *
 *   readonly query = queryState({ tab: 'offers', q: '', page: 1 });
 *   this.query.value().page          // typed: number
 *   this.query.set({ q: 'milk', page: 1 });
 *
 * Numbers are parsed as numbers (invalid → default). Updates use replaceUrl,
 * so typing in a search box doesn't flood the browser history.
 * Must be created in an injection context.
 */
export function queryState<T extends Record<string, QueryValue>>(
  defaults: T,
  options: { allowed?: Partial<Record<keyof T, readonly QueryValue[]>> } = {},
): QueryState<T> {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const params = toSignal(route.queryParamMap, { initialValue: route.snapshot.queryParamMap });

  const value = computed(() => {
    const map = params();
    const result = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof T & string)[]) {
      const raw = map.get(key);
      if (raw === null) continue;
      const fallback = defaults[key];
      const parsed = typeof fallback === 'number' ? Number(raw) : raw;
      if (typeof fallback === 'number' && (!Number.isFinite(parsed) || (parsed as number) < 0)) {
        continue;
      }
      const allowed = options.allowed?.[key];
      if (allowed && !allowed.includes(parsed)) continue;
      result[key] = parsed as T[typeof key];
    }
    return result;
  });

  return {
    value,
    set(patch) {
      const queryParams: Params = {};
      for (const [key, val] of Object.entries(patch)) {
        queryParams[key] = val === defaults[key] || val === '' ? null : val;
      }
      router.navigate([], {
        relativeTo: route,
        queryParams,
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    },
  };
}
