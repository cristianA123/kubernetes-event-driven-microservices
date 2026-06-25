import express from 'express';
import { buildContainer } from './container';
import { createOrderRouter } from './infrastructure/http/OrderRouter';

const PORT = process.env.PORT ?? '3002';
const NATS_URL = process.env.NATS_URL ?? 'nats://localhost:4222';

async function bootstrap(): Promise<void> {
  const container = buildContainer(NATS_URL);

  const eventPublisher = container.resolve('eventPublisher');
  await eventPublisher.connect();

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'order-service' }));
  app.use(createOrderRouter(container.resolve('orderController')));

  app.listen(Number(PORT), () => console.log(`[order-service] corriendo en puerto ${PORT}`));
}

bootstrap().catch((err: unknown) => {
  console.error('[order-service] Error fatal al iniciar:', err);
  process.exit(1);
});
