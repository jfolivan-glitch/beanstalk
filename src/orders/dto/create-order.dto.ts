
export class CreateOrderItemDto {
  productId: number;
  quantity: number;
}

export class CreateOrderDto {
  customerId: number;
  items: CreateOrderItemDto[];
}
