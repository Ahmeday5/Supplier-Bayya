import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { FETCH_ERROR_MESSAGES, withErrorMessages } from '../../../core/http/api-error';
import { SUPPLIER_API_URL } from '../../../core/http/api-url.token';
import { findInPages } from '../../../core/http/find-in-pages';
import { Collected, collectPages } from '../../../core/http/collect-pages';
import { toHttpParams } from '../../../core/http/http-params.util';
import { Order, OrdersResponse, OrderStatus } from '../models/order.model';

/** Backend endpoint for each order status tab. */
const ORDER_STATUS_ENDPOINTS: Record<OrderStatus, string> = {
  Pending: 'getPendingSupplierOrders',
  Confirmed: 'getConfirmedOrders',
  Shipped: 'getShippedOrders',
  Delivered: 'getDeliveredOrders',
};

/** Page size used when searching for a single order across pages. */
const LOOKUP_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(SUPPLIER_API_URL);

  getSupplierOrdersByStatus(
    status: OrderStatus,
    page: number,
    pageSize: number,
  ): Observable<OrdersResponse> {
    const endpoint = ORDER_STATUS_ENDPOINTS[status];
    if (!endpoint) {
      return throwError(() => new Error(`حالة الطلب غير مدعومة: ${status}`));
    }

    return this.http.get<OrdersResponse>(`${this.baseUrl}/${endpoint}`, {
      params: toHttpParams({ page, pageSize }),
      context: withErrorMessages(
        {
          404: 'لم يتم العثور على الطلبات المطلوبة.',
          fallback: 'فشل جلب الطلبات',
        },
        FETCH_ERROR_MESSAGES,
      ),
    });
  }

  /** Every order of a status (capped) — the orders page filters and sorts them locally. */
  getAllOrdersByStatus(status: OrderStatus): Observable<Collected<Order>> {
    return collectPages((page, size) => this.getSupplierOrdersByStatus(status, page, size));
  }

  /**
   * One order by id. The API has no "get by id" endpoint, so this walks the
   * pages of the order's status tab until it finds it (undefined if not found).
   */
  findOrder(status: OrderStatus, orderId: number): Observable<Order | undefined> {
    return findInPages(
      (page) => this.getSupplierOrdersByStatus(status, page, LOOKUP_PAGE_SIZE),
      (order) => order.id === orderId,
    );
  }

  confirmOrCancelOrder(orderId: number, isConfirmed: boolean) {
    return this.http.post(`${this.baseUrl}/confirmOrCancelSupplierOrder/${orderId}`, null, {
      params: toHttpParams({ isConfirmed }),
    });
  }

  markAsShipped(orderId: number) {
    return this.http.post(`${this.baseUrl}/markAsShipped/${orderId}`, null);
  }

  markAsDelivered(orderId: number) {
    return this.http.post(`${this.baseUrl}/markAsDelivered/${orderId}`, null);
  }

  returnOrder(body: { supplierOrderItemId: number; quantity: number }[]) {
    return this.http.post(`${this.baseUrl}/returnOrder`, body, {
      responseType: 'text',
    });
  }
}
