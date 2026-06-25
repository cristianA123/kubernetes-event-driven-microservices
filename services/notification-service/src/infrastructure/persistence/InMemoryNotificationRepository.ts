import type { NotificationRepository } from '../../domain/ports/NotificationRepository';
import type { Notification } from '../../domain/entities/Notification';

export class InMemoryNotificationRepository implements NotificationRepository {
  private readonly store: Notification[] = [];

  async save(notification: Notification): Promise<void> {
    this.store.push(notification);
  }

  async findAll(): Promise<Notification[]> {
    return [...this.store];
  }
}
