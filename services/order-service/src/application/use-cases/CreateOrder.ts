import type { OrderRepository } from '../../domain/ports/OrderRepository';
import type { EventPublisher } from '../../domain/ports/EventPublisher';
import type { OrderPlainObject, OrderType } from '../../domain/entities/Order';
import { Order } from '../../domain/entities/Order';

export interface CreateOrderInput {
  monto: number;
  moneda?: string;
  tipo?: OrderType;
}

export interface CreateOrderOutput {
  order: OrderPlainObject;
}

export class CreateOrderUseCase {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly eventPublisher: EventPublisher,
  ) {}

  async execute(input: CreateOrderInput): Promise<CreateOrderOutput> {
    const { monto, moneda = 'USD', tipo = 'compra' } = input;

    const order = Order.create(monto, moneda, tipo);

    await this.orderRepository.save(order);
    await this.eventPublisher.publishOrderCreated(order);

    return { order: order.toPlainObject() };
  }
}
