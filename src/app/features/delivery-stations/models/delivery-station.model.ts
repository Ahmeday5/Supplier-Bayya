export interface MyDeliveryStation {
  id: number;
  deliveryStationName: string;
  minimumOrderPrice: number;
}

export interface AllDeliveryStation {
  id: number;
  name: string;
  minimumOrderPrice?: number;
}
