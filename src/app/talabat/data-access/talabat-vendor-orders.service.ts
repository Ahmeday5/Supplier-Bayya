import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { toHttpParams } from '../../core/http/http-params.util';
import { TALABAT_API, unwrap, vendorContext } from '../core/talabat-http';
import { OrderStatus } from '../models/enums';
import {
  ApiEnvelope,
  MessageResponse,
  OrderDto,
  OrderFilters,
  Page,
} from '../models/talabat.models';

/** Newest first (dates are UTC strings without "Z", so compare as UTC). */
const byNewest = (a: OrderDto, b: OrderDto) =>
  Date.parse(b.createdAt + (b.createdAt.endsWith('Z') ? '' : 'Z')) -
  Date.parse(a.createdAt + (a.createdAt.endsWith('Z') ? '' : 'Z'));

@Injectable({ providedIn: 'root' })
export class TalabatVendorOrdersService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(TALABAT_API)}/TalabatVendor/orders`;

  list(filters: OrderFilters): Observable<Page<OrderDto>> {
    return this.http
      .get<ApiEnvelope<Page<OrderDto>>>(this.base, {
        params: toHttpParams({ ...filters }),
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  /**
   * The API filters by ONE status; a tab like "in progress" covers several.
   * Requests each status (same page) in parallel and merges them newest-first.
   */
  listByStatuses(
    statuses: readonly OrderStatus[],
    filters: Omit<OrderFilters, 'status'>,
  ): Observable<Page<OrderDto>> {
    if (statuses.length === 1) return this.list({ ...filters, status: statuses[0] });

    return forkJoin(statuses.map((status) => this.list({ ...filters, status }))).pipe(
      map((pages) => ({
        items: pages.flatMap((p) => p.items).sort(byNewest),
        page: filters.page,
        pageSize: filters.pageSize,
        totalItems: pages.reduce((sum, p) => sum + p.totalItems, 0),
        totalPages: Math.max(0, ...pages.map((p) => p.totalPages)),
      })),
    );
  }

  get(orderId: number): Observable<OrderDto> {
    return this.http
      .get<ApiEnvelope<OrderDto>>(`${this.base}/${orderId}`, { context: vendorContext() })
      .pipe(unwrap());
  }

  /** Only transitions from ORDER_TRANSITIONS are accepted by the server. */
  changeStatus(orderId: number, status: OrderStatus, reason?: string): Observable<MessageResponse> {
    return this.http.put<MessageResponse>(
      `${this.base}/${orderId}/status`,
      { status, reason: reason || undefined },
      { context: vendorContext() },
    );
  }
}
