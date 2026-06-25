import type { Order } from '../entities/Order';

export interface EventPublisher {
  publishOrderCreated(order: Order): Promise<void>;
  publishRawEvent(subject: string, payload: unknown): Promise<void>;
}
