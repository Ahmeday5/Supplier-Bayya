import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { SUPPLIER_API_URL } from '../../../core/http/api-url.token';
import { findInPages } from '../../../core/http/find-in-pages';
import { toHttpParams } from '../../../core/http/http-params.util';
import { emptyPage } from '../../../core/models/paged-response.model';
import { PenaltiesResponse } from '../models/penalty.model';
import { ReturnOrder, ReturnsResponse } from '../models/return-order.model';
import { SupplierStatementsResponse } from '../models/statement.model';

/** Page size used when searching for a single return across pages. */
const LOOKUP_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class ReportsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(SUPPLIER_API_URL);

  getSupplierPenalties(page?: number, pageSize?: number): Observable<PenaltiesResponse> {
    return this.http
      .get<PenaltiesResponse>(`${this.baseUrl}/getSupplierPenalties`, {
        params: toHttpParams({ page, pageSize }),
      })
      .pipe(map((response) => (response?.items ? response : emptyPage(1, 10))));
  }

  getSupplierStatements(page = 1, pageSize = 10): Observable<SupplierStatementsResponse> {
    return this.http.get<SupplierStatementsResponse>(`${this.baseUrl}/getSupplierStatements`, {
      params: toHttpParams({ page, pageSize }),
    });
  }

  getReturnOrders(page = 1, pageSize = 10): Observable<ReturnsResponse> {
    return this.http.get<ReturnsResponse>(`${this.baseUrl}/getReturnOrders`, {
      params: toHttpParams({ page, pageSize }),
    });
  }

  /**
   * One return by its order id. The API has no "get by id" endpoint, so this
   * walks the returns pages until it finds it (undefined if not found).
   */
  findReturnOrder(supplierOrderId: number): Observable<ReturnOrder | undefined> {
    return findInPages(
      (page) => this.getReturnOrders(page, LOOKUP_PAGE_SIZE),
      (ret) => ret.supplierOrderId === supplierOrderId,
    );
  }
}
