import type { Notification } from '../entities/Notification';

export interface NotificationRepository {
  save(notification: Notification): Promise<void>;
  findAll(): Promise<Notification[]>;
}
