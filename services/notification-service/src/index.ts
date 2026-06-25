import express from 'express';
import { buildContainer } from './container';
import { createNotificationRouter } from './infrastructure/http/NotificationRouter';

const PORT = process.env.PORT ?? '3003';
const NATS_URL = process.env.NATS_URL ?? 'nats://localhost:4222';

async function bootstrap(): Promise<void> {
  const container = buildContainer(NATS_URL);

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }));
  app.use(createNotificationRouter(container.resolve('notificationController')));

  app.listen(Number(PORT), () => console.log(`[notification-service] corriendo en puerto ${PORT}`));

  container.resolve('natsConsumer').connect();
}

bootstrap().catch((err: unknown) => {
  console.error('[notification-service] Error fatal al iniciar:', err);
  process.exit(1);
});
