import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { PagedResponse } from '../models/paged-response.model';

export interface Collected<T> {
  items: T[];
  /** Total reported by the server (may exceed `items.length` when capped). */
  totalItems: number;
  /** True when the cap was reached and older items were not loaded. */
  capped: boolean;
}

/**
 * Loads every page of a paginated endpoint (page 1 first, then the rest in
 * parallel), up to `maxItems`. Lets list pages filter/sort/search on the client
 * when the API itself offers no filters.
 */
export function collectPages<T>(
  fetchPage: (page: number, pageSize: number) => Observable<PagedResponse<T>>,
  pageSize = 100,
  maxItems = 2000,
): Observable<Collected<T>> {
  const maxPages = Math.max(1, Math.floor(maxItems / pageSize));

  return fetchPage(1, pageSize).pipe(
    switchMap((first) => {
      const pages = Math.min(first.totalPages || 1, maxPages);
      const rest = Array.from({ length: pages - 1 }, (_, i) => fetchPage(i + 2, pageSize));
      const all$ = rest.length ? forkJoin(rest) : of([] as PagedResponse<T>[]);
      return all$.pipe(
        map((others) => {
          const items = [first, ...others].flatMap((p) => p.items ?? []);
          const totalItems = first.totalItems ?? items.length;
          return { items, totalItems, capped: totalItems > items.length };
        }),
      );
    }),
  );
}
