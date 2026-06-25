import type { OrderRepository } from '../../domain/ports/OrderRepository';
import type { OrderPlainObject } from '../../domain/entities/Order';
import { OrderId } from '../../domain/value-objects/OrderId';

export interface GetOrderByIdInput {
  id: string;
}

export interface GetOrderByIdOutput {
  order: OrderPlainObject | null;
}

export class GetOrderByIdUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: GetOrderByIdInput): Promise<GetOrderByIdOutput> {
    const orderId = new OrderId(input.id);
    const order = await this.orderRepository.findById(orderId);
    return { order: order ? order.toPlainObject() : null };
  }
}
