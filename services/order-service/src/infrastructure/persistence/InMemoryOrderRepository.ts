import type { OrderRepository } from '../../domain/ports/OrderRepository';
import type { Order } from '../../domain/entities/Order';
import type { OrderId } from '../../domain/value-objects/OrderId';

export class InMemoryOrderRepository implements OrderRepository {
  private readonly store: Map<string, Order> = new Map();

  async save(order: Order): Promise<void> {
    this.store.set(order.id.value, order);
  }

  async findAll(): Promise<Order[]> {
    return Array.from(this.store.values());
  }

  async findById(id: OrderId): Promise<Order | null> {
    return this.store.get(id.value) ?? null;
  }
}
