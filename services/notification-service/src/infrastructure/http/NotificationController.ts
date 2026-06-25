import type { Request, Response } from 'express';
import type { GetNotificationsUseCase } from '../../application/use-cases/GetNotifications';

export class NotificationController {
  constructor(private readonly getNotificationsUseCase: GetNotificationsUseCase) {}

  async getAll(_req: Request, res: Response): Promise<void> {
    const notifications = await this.getNotificationsUseCase.execute();
    res.json(notifications);
  }
}
