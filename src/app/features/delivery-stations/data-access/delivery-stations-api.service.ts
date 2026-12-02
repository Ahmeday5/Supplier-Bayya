import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { FETCH_ERROR_MESSAGES, withErrorMessages } from '../../../core/http/api-error';
import { SUPPLIER_API_URL } from '../../../core/http/api-url.token';
import { AllDeliveryStation, MyDeliveryStation } from '../models/delivery-station.model';

@Injectable({ providedIn: 'root' })
export class DeliveryStationsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(SUPPLIER_API_URL);

  getMyDeliveryStations(): Observable<MyDeliveryStation[]> {
    return this.http.get<MyDeliveryStation[]>(`${this.baseUrl}/getMyDeliveryStations`);
  }

  getAllDeliveryStations(): Observable<AllDeliveryStation[]> {
    return this.http.get<AllDeliveryStation[]>(`${this.baseUrl}/getAllDeliveryStation`);
  }

  addDeliveryStations(
    body: { deliveryStationId: number; minimumOrderPrice: number }[],
  ): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/addDeliveryStations`, body, {
      context: withErrorMessages(
        {
          400: 'محطة التوصيل مضافة بالفعل لهذا المورد',
          fallback: 'فشل اضافة المحطات',
        },
        FETCH_ERROR_MESSAGES,
      ),
    });
  }

  updateDeliveryStation(body: {
    deliveryStationId: number;
    minimumOrderPrice: number;
  }): Observable<unknown> {
    return this.http.put(`${this.baseUrl}/updateDeliveryStation`, body);
  }

  deleteSupplierDeliveryStation(stationId: number): Observable<unknown> {
    return this.http.delete(`${this.baseUrl}/deleteSupplierDeliveryStation/${stationId}`);
  }
}
