import { PagedResponse } from '../../../core/models/paged-response.model';

export interface SupplierStatement {
  id: number;
  supplierOrderId: number;
  amount: number;
  title: string;
  buyerName: string;
  propertyName: string;
  deliveryDate: string;
  createdAt: string;
}

export type SupplierStatementsResponse = PagedResponse<SupplierStatement>;
