import { Router } from 'express';
import type { RateController } from './RateController';

export function createRateRouter(controller: RateController): Router {
  const router = Router();
  router.get('/rates', (req, res) => controller.current(req, res));
  router.get('/rates/history', (req, res) => controller.history(req, res));
  return router;
}
