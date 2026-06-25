import { Router } from 'express';
import type { NotificationController } from './NotificationController';

export function createNotificationRouter(controller: NotificationController): Router {
  const router = Router();
  router.get('/notifications', (req, res) => controller.getAll(req, res));
  return router;
}
