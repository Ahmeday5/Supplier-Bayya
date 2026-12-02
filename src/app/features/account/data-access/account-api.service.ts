import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { SUPPLIER_API_URL } from '../../../core/http/api-url.token';
import { MyProfile } from '../models/profile.model';
import { SupplierRatingsResponse } from '../models/rating.model';
import { allIndebtednes } from '../models/wallet.model';

@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(SUPPLIER_API_URL);

  getMyProfile(): Observable<MyProfile> {
    return this.http
      .get<MyProfile>(`${this.baseUrl}/GetMyProfile`)
      .pipe(map((response) => response || { data: [] }));
  }

  getAllIndebtedness(): Observable<allIndebtednes> {
    return this.http
      .get<allIndebtednes>(`${this.baseUrl}/GetMyWallet`)
      .pipe(map((response) => response || { data: [] }));
  }

  getSupplierRatings(supplierId: number): Observable<SupplierRatingsResponse> {
    return this.http.get<SupplierRatingsResponse>(
      `${this.baseUrl}/getSupplierRatings/${supplierId}`,
    );
  }
}
