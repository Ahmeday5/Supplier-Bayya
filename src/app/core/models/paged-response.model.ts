/** Standard paginated payload returned by the supplier API. */
export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/** An empty page — used as a safe fallback when the API returns no data. */
export function emptyPage<T>(page = 1, pageSize = 10): PagedResponse<T> {
  return { items: [], page, pageSize, totalItems: 0, totalPages: 0 };
}
