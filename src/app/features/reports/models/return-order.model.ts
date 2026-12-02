import { PagedResponse } from '../../../core/models/paged-response.model';

export interface ReturnItem {
  id: number;
  supplierOrderItemId: number;
  supplierOrderId: number;
  returnedQuantity: number;
  returnDate: string;
  productName: string;
  unitPrice: number;
}

export interface ReturnOrder {
  supplierOrderId: number;
  orderDate: string;
  buyerName: string;
  totalReturnedQuantity: number;
  totalRefundAmount: number;
  items: ReturnItem[];
}

export type ReturnsResponse = PagedResponse<ReturnOrder>;
