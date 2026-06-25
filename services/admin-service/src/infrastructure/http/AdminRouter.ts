import { Router } from 'express';
import type { AdminController } from './AdminController';

export function createAdminRouter(controller: AdminController): Router {
  const router = Router();
  router.get('/api/nats', (req, res) => controller.stats(req, res));
  router.get('/', (req, res) => controller.panel(req, res));
  return router;
}
