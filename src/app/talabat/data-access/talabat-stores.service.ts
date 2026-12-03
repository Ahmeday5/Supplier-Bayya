import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  TALABAT_API,
  toFormData,
  unwrap,
  unwrapRequired,
  vendorContext,
} from '../core/talabat-http';
import {
  ApiEnvelope,
  bySortOrder,
  MainCategoryDto,
  MessageResponse,
  StoreDetailsDto,
  StoreDto,
  StoreFormValue,
} from '../models/talabat.models';

@Injectable({ providedIn: 'root' })
export class TalabatStoresService {
  private readonly http = inject(HttpClient);
  private readonly vendor = `${inject(TALABAT_API)}/TalabatVendor`;
  private readonly base = `${this.vendor}/stores`;

  /** Active main categories, each with its active sub categories (store form). */
  mainCategories(): Observable<MainCategoryDto[]> {
    return this.http
      .get<ApiEnvelope<MainCategoryDto[]>>(`${this.vendor}/mainCategories`, {
        context: vendorContext(),
      })
      .pipe(
        unwrap(),
        map((list) =>
          (list ?? [])
            .map((c) => ({ ...c, subCategories: [...(c.subCategories ?? [])].sort(bySortOrder) }))
            .sort(bySortOrder),
        ),
      );
  }

  list(): Observable<StoreDto[]> {
    return this.http
      .get<ApiEnvelope<StoreDto[]>>(this.base, { context: vendorContext() })
      .pipe(unwrap());
  }

  /** The store and its main category (whose flags drive the product form). */
  get(storeId: number): Observable<StoreDetailsDto> {
    return this.http
      .get<ApiEnvelope<StoreDetailsDto>>(`${this.base}/${storeId}`, { context: vendorContext() })
      .pipe(unwrap());
  }

  create(value: StoreFormValue): Observable<StoreDto> {
    const body = toFormData({
      MainCategoryId: value.mainCategoryId,
      SubCategoryIds: value.subCategoryIds,
      Name: value.name,
      Description: value.description,
      Logo: value.logo,
      Cover: value.cover,
    });
    return this.http
      .post<ApiEnvelope<StoreDto>>(this.base, body, { context: vendorContext() })
      .pipe(unwrapRequired());
  }

  /**
   * The main category can't change, so it isn't sent. SubCategoryIds is a full
   * replace (none sent = cleared); omitted images keep the current ones.
   */
  update(storeId: number, value: StoreFormValue): Observable<StoreDto> {
    const body = toFormData({
      Name: value.name,
      SubCategoryIds: value.subCategoryIds,
      Description: value.description,
      Logo: value.logo,
      Cover: value.cover,
    });
    return this.http
      .put<ApiEnvelope<StoreDto>>(`${this.base}/${storeId}`, body, { context: vendorContext() })
      .pipe(unwrap());
  }

  /** Opens / closes the whole store. */
  setActive(storeId: number, isActive: boolean): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.base}/${storeId}/active`, null, {
      params: new HttpParams().set('isActive', isActive),
      context: vendorContext(),
    });
  }

  /** Distinct product categories of a store (filter + form suggestions). */
  categories(storeId: number): Observable<string[]> {
    return this.http
      .get<ApiEnvelope<unknown[]>>(`${this.base}/${storeId}/categories`, {
        context: vendorContext(),
      })
      .pipe(unwrap(), map(toCategoryNames));
  }
}

/** Category names from whatever shape the API returns (strings or {name}/{category}). */
function toCategoryNames(list: unknown[] | null | undefined): string[] {
  const names = (list ?? [])
    .map((c) => {
      if (typeof c === 'string') return c;
      const item = c as { name?: string; category?: string } | null;
      return item?.name ?? item?.category ?? '';
    })
    .map((name) => name.trim())
    .filter(Boolean);
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'ar'));
}
