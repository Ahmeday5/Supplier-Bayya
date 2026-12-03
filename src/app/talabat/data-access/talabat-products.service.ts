import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { toHttpParams } from '../../core/http/http-params.util';
import {
  TALABAT_API,
  toFormData,
  unwrap,
  unwrapRequired,
  vendorContext,
} from '../core/talabat-http';
import {
  ApiEnvelope,
  MessageResponse,
  Page,
  ProductDto,
  ProductFilters,
} from '../models/talabat.models';

/**
 * Form values of a product. `extra` holds the fields of the sections enabled by
 * the store's main category, with their API (PascalCase) names,
 * e.g. { PreparationTimeMinutes: 15, IsSpicy: true }.
 */
export interface ProductFormValue {
  name: string;
  description: string;
  category: string;
  price: number;
  priceBefore: number | null;
  isAvailable: boolean;
  image: File | null;
  extra: Record<string, string | number | boolean | null>;
}

/** One product API for every store (whatever its main category). */
@Injectable({ providedIn: 'root' })
export class TalabatProductsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(TALABAT_API)}/TalabatVendor`;

  list(storeId: number, filters: ProductFilters): Observable<Page<ProductDto>> {
    return this.http
      .get<ApiEnvelope<Page<ProductDto>>>(`${this.base}/stores/${storeId}/products`, {
        params: toHttpParams({ ...filters }),
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  create(storeId: number, value: ProductFormValue): Observable<ProductDto> {
    return this.http
      .post<ApiEnvelope<ProductDto>>(
        `${this.base}/stores/${storeId}/products`,
        this.toBody(value),
        {
          context: vendorContext(),
        },
      )
      .pipe(unwrapRequired());
  }

  /** Full replace; omitting the image keeps the current one. */
  update(id: number, value: ProductFormValue): Observable<ProductDto> {
    return this.http
      .put<ApiEnvelope<ProductDto>>(`${this.base}/products/${id}`, this.toBody(value), {
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.base}/products/${id}`, {
      context: vendorContext(),
    });
  }

  setAvailability(id: number, isAvailable: boolean): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${this.base}/products/${id}/availability`,
      { isAvailable },
      { context: vendorContext() },
    );
  }

  private toBody(value: ProductFormValue): FormData {
    return toFormData({
      Name: value.name,
      Description: value.description,
      Category: value.category,
      Price: value.price,
      PriceBefore: value.priceBefore,
      IsAvailable: value.isAvailable,
      Image: value.image,
      ...value.extra,
    });
  }
}
