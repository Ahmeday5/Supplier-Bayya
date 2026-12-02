import { EMPTY, expand, first, map, Observable } from 'rxjs';
import { PagedResponse } from '../models/paged-response.model';

/** Safety cap so a misbehaving API can never cause an endless request loop. */
const MAX_PAGES = 50;

/**
 * Walks a paginated endpoint page by page (1, 2, 3, ...) and emits the first item
 * matching `predicate`, or `undefined` if no page contains it.
 *
 * Used where the backend has no "get one by id" endpoint: the details pages can
 * load their item from the URL alone (so a browser refresh works).
 */
export function findInPages<T>(
  fetchPage: (page: number) => Observable<PagedResponse<T>>,
  predicate: (item: T) => boolean,
): Observable<T | undefined> {
  return fetchPage(1).pipe(
    expand((res, index) => {
      const fetchedPages = index + 1;
      const hasMore = fetchedPages < Math.min(res.totalPages, MAX_PAGES);
      return !res.items.some(predicate) && hasMore ? fetchPage(fetchedPages + 1) : EMPTY;
    }),
    map((res) => res.items.find(predicate)),
    first((item) => item !== undefined, undefined),
  );
}
