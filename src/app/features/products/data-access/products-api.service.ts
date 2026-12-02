import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { FETCH_ERROR_MESSAGES, withErrorMessages } from '../../../core/http/api-error';
import { SUPPLIER_API_URL } from '../../../core/http/api-url.token';
import { toHttpParams } from '../../../core/http/http-params.util';
import { emptyPage } from '../../../core/models/paged-response.model';
import { categoryData } from '../models/category.model';
import {
  AddProductBody,
  allProducts,
  productResponse,
  ProductFilterType,
  ProductsResponse,
  UpdateProductBody,
} from '../models/product.model';

/** Backend endpoint for each product filter tab. */
const PRODUCT_FILTER_ENDPOINTS: Record<ProductFilterType, string> = {
  offers: 'getSupplierProductsWithOffersWithSearch',
  published: 'getActiveSupplierProductsWithSearch',
  unpublished: 'getNotActiveSupplierProductsWithSearch',
  unavailable: 'getUnavailableSupplierProductsWithSearch',
};

@Injectable({ providedIn: 'root' })
export class ProductsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(SUPPLIER_API_URL);

  /* ─────────── the supplier's own products ─────────── */

  /** Products of the current supplier for a filter tab, optionally searched by name. */
  getSupplierProducts(
    filter: ProductFilterType,
    searchTerm?: string,
  ): Observable<ProductsResponse> {
    return this.http.get<ProductsResponse>(`${this.baseUrl}/${PRODUCT_FILTER_ENDPOINTS[filter]}`, {
      params: toHttpParams({ productName: searchTerm?.trim() }),
    });
  }

  toggleProductStatus(id: number): Observable<unknown> {
    return this.http.put<unknown>(`${this.baseUrl}/toggleStatus/${id}`, null);
  }

  deleteSupplierProduct(id: number): Observable<unknown> {
    return this.http.delete<unknown>(`${this.baseUrl}/deleteSupplierProduct/${id}`, {
      context: withErrorMessages(
        {
          400: 'لا يمكن حذف هذا المنتج لانه بالفعل مستخدم في طلبات اخري',
          404: 'المنتج غير موجود',
          fallback: 'فشل في حذف المنتج',
        },
        FETCH_ERROR_MESSAGES,
      ),
    });
  }

  updateSupplierProduct(id: number, body: UpdateProductBody): Observable<unknown> {
    return this.http.put<unknown>(`${this.baseUrl}/updateSupplierProduct/${id}`, body);
  }

  addSupplierProduct(body: AddProductBody): Observable<unknown> {
    return this.http.post<unknown>(`${this.baseUrl}/addSupplierProduct`, body);
  }

  /* ─────────── catalog (to add new products from) ─────────── */

  getAllCategories(): Observable<categoryData> {
    return this.http.get<categoryData>(`${this.baseUrl}/categories`).pipe(
      map(
        (response) =>
          response || {
            message: 'Categories retrieved successfully',
            data: [],
          },
      ),
    );
  }

  getAllProducts(page?: number, pageSize?: number, category?: string): Observable<productResponse> {
    return this.http
      .get<productResponse>(`${this.baseUrl}/products`, {
        params: toHttpParams({ page, pageSize, category }),
      })
      .pipe(
        map((response) =>
          response?.data
            ? response
            : {
                message: 'Products retrieved successfully',
                data: emptyPage<allProducts>(1, 10),
              },
        ),
      );
  }

  getProductsByName(productName: string, page = 1, pageSize = 10): Observable<productResponse> {
    return this.http
      .get<productResponse>(`${this.baseUrl}/getProductsByName`, {
        params: toHttpParams({
          productName,
          page: page > 0 ? page : undefined,
          pageSize: pageSize > 0 ? pageSize : undefined,
        }),
      })
      .pipe(
        map((response) =>
          response?.data
            ? response
            : {
                message: 'Search completed successfully',
                data: emptyPage<allProducts>(page, pageSize),
              },
        ),
      );
  }
}
