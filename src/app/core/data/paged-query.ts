import { effect, untracked } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../models/paged-response.model';
import { queryState } from '../routing/query-state';
import { pagedData, RemoteDataOptions } from './remote-data';

/**
 * A server-paginated list whose page and page size live in the URL
 * (?page=3&size=20), wired once for every simple report/list page:
 *
 *   readonly list = pagedQuery((page, size) => this.api.getPenalties(page, size));
 *   list.data.items() · list.query.set({ page: 2 })
 *
 * Must be created in an injection context.
 */
export function pagedQuery<T>(
  request: (page: number, size: number) => Observable<PagedResponse<T>>,
  options: RemoteDataOptions & { sizes?: number[] } = {},
) {
  const sizes = options.sizes ?? [10, 20, 50];
  const query = queryState({ page: 1, size: sizes[0] }, { allowed: { size: sizes } });
  const data = pagedData((page) => request(page, query.value().size), {
    ...options,
    immediate: false,
  });

  let shownSize = 0;
  effect(() => {
    const { page, size } = query.value();
    untracked(() => {
      if (size !== shownSize) data.updateItems(() => []); // new page size → skeleton
      shownSize = size;
      data.load(page);
    });
  });

  return { query, data, sizes };
}
