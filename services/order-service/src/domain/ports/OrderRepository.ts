import type { Order } from '../entities/Order';
import type { OrderId } from '../value-objects/OrderId';

export interface OrderRepository {
  save(order: Order): Promise<void>;
  findAll(): Promise<Order[]>;
  findById(id: OrderId): Promise<Order | null>;
}
