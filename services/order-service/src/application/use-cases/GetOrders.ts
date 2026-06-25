import type { OrderRepository } from '../../domain/ports/OrderRepository';
import type { OrderPlainObject } from '../../domain/entities/Order';

export interface GetOrdersOutput {
  orders: OrderPlainObject[];
}

export class GetOrdersUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(): Promise<GetOrdersOutput> {
    const orders = await this.orderRepository.findAll();
    return { orders: orders.map((o) => o.toPlainObject()) };
  }
}
