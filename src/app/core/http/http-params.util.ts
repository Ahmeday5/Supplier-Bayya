import { HttpParams } from '@angular/common/http';

type ParamValue = string | number | boolean | null | undefined;

/**
 * Builds HttpParams from a plain object, skipping null/undefined and blank strings
 * (so optional filters are simply omitted from the query string).
 */
export function toHttpParams(values: Record<string, ParamValue>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    params = params.set(key, String(value));
  }
  return params;
}
