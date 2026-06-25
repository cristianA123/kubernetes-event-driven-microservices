import { Router } from 'express';
import type { OrderController } from './OrderController';

export function createOrderRouter(controller: OrderController): Router {
  const router = Router();

  router.get('/orders', (req, res) => controller.getAll(req, res));
  router.get('/orders/:id', (req, res) => controller.getById(req, res));
  router.post('/orders', (req, res) => controller.create(req, res));
  router.post('/orders2', (req, res) => controller.createLegacy(req, res));

  return router;
}
