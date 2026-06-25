import type { NotificationRepository } from '../../domain/ports/NotificationRepository';
import type { NotificationPlainObject } from '../../domain/entities/Notification';

export class GetNotificationsUseCase {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(): Promise<NotificationPlainObject[]> {
    const notifications = await this.notificationRepository.findAll();
    return notifications.map((n) => n.toPlainObject());
  }
}
