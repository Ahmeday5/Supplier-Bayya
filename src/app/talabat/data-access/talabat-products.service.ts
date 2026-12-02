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
import { StoreType } from '../models/enums';
import {
  AnyProduct,
  ApiEnvelope,
  MessageResponse,
  Page,
  ProductFilters,
} from '../models/talabat.models';

/** Each store type has its own product table and endpoints. */
const SEGMENT: Record<StoreType, string> = {
  Restaurant: 'restaurant-products',
  Supermarket: 'supermarket-products',
  Pharmacy: 'pharmacy-products',
};

/**
 * Form values of a product. `extra` holds the type-specific fields with their
 * API (PascalCase) names, e.g. { PreparationTimeMinutes: 15, IsSpicy: true }.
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

@Injectable({ providedIn: 'root' })
export class TalabatProductsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(TALABAT_API)}/TalabatVendor`;

  list(storeId: number, filters: ProductFilters): Observable<Page<AnyProduct>> {
    return this.http
      .get<ApiEnvelope<Page<AnyProduct>>>(`${this.base}/stores/${storeId}/products`, {
        params: toHttpParams({ ...filters }),
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  create(storeId: number, type: StoreType, value: ProductFormValue): Observable<AnyProduct> {
    return this.http
      .post<ApiEnvelope<AnyProduct>>(
        `${this.base}/stores/${storeId}/${SEGMENT[type]}`,
        this.toBody(value),
        { context: vendorContext() },
      )
      .pipe(unwrapRequired());
  }

  /** Omitting the image keeps the current one. */
  update(id: number, type: StoreType, value: ProductFormValue): Observable<AnyProduct> {
    return this.http
      .put<ApiEnvelope<AnyProduct>>(`${this.base}/${SEGMENT[type]}/${id}`, this.toBody(value), {
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  delete(id: number, type: StoreType): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.base}/${SEGMENT[type]}/${id}`, {
      context: vendorContext(),
    });
  }

  setAvailability(id: number, type: StoreType, isAvailable: boolean): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${this.base}/${SEGMENT[type]}/${id}/availability`,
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
