import express from 'express';
import { InMemoryNotificationRepository } from './infrastructure/persistence/InMemoryNotificationRepository';
import { NatsConsumer } from './infrastructure/nats/NatsConsumer';
import { ProcessOrderCreatedUseCase } from './application/use-cases/ProcessOrderCreated';
import { GetNotificationsUseCase } from './application/use-cases/GetNotifications';
import { NotificationController } from './infrastructure/http/NotificationController';
import { createNotificationRouter } from './infrastructure/http/NotificationRouter';

const PORT = process.env.PORT ?? '3003';
const NATS_URL = process.env.NATS_URL ?? 'nats://localhost:4222';

async function bootstrap(): Promise<void> {
  const notificationRepository = new InMemoryNotificationRepository();
  const processOrderCreated = new ProcessOrderCreatedUseCase(notificationRepository);
  const getNotifications = new GetNotificationsUseCase(notificationRepository);

  const natsConsumer = new NatsConsumer(NATS_URL, processOrderCreated);
  const controller = new NotificationController(getNotifications);

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'notification-service' });
  });

  app.use(createNotificationRouter(controller));

  app.listen(Number(PORT), () => {
    console.log(`[notification-service] corriendo en puerto ${PORT}`);
  });

  // Conectar a NATS después de levantar HTTP (no bloquea el arranque)
  natsConsumer.connect();
}

bootstrap().catch((err: unknown) => {
  console.error('[notification-service] Error fatal al iniciar:', err);
  process.exit(1);
});
