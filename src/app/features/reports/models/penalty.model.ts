import { PagedResponse } from '../../../core/models/paged-response.model';

export interface AllPenalties {
  id: number;
  supplierOrderId: number;
  penaltyAmount: number;
  reason: string;
  buyerName: string;
  deliveryDate: string;
  createdAt: string;
}

export type PenaltiesResponse = PagedResponse<AllPenalties>;
