import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TALABAT_API, unwrap, unwrapRequired, vendorContext } from '../core/talabat-http';
import { ApiEnvelope, BranchDto, MessageResponse, UpsertBranch } from '../models/talabat.models';

@Injectable({ providedIn: 'root' })
export class TalabatBranchesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(TALABAT_API)}/TalabatVendor`;

  list(storeId: number): Observable<BranchDto[]> {
    return this.http
      .get<ApiEnvelope<BranchDto[]>>(`${this.base}/stores/${storeId}/branches`, {
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  create(storeId: number, body: UpsertBranch): Observable<BranchDto> {
    return this.http
      .post<ApiEnvelope<BranchDto>>(`${this.base}/stores/${storeId}/branches`, body, {
        context: vendorContext(),
      })
      .pipe(unwrapRequired());
  }

  update(branchId: number, body: UpsertBranch): Observable<BranchDto> {
    return this.http
      .put<ApiEnvelope<BranchDto>>(`${this.base}/branches/${branchId}`, body, {
        context: vendorContext(),
      })
      .pipe(unwrap());
  }

  /** Temporary open/close (e.g. busy, holiday). */
  setOpen(branchId: number, isOpen: boolean): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.base}/branches/${branchId}/open`, null, {
      params: new HttpParams().set('isOpen', isOpen),
      context: vendorContext(),
    });
  }

  /** A branch with past orders is deactivated instead of deleted — `message` says which. */
  delete(branchId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.base}/branches/${branchId}`, {
      context: vendorContext(),
    });
  }
}
