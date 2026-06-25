import express from 'express';
import { buildContainer } from './container';
import { createAdminRouter } from './infrastructure/http/AdminRouter';

const PORT = process.env.PORT ?? '3000';
const NATS_MONITOR_URL = process.env.NATS_MONITOR_URL ?? 'http://nats-headless.messaging.svc.cluster.local:8222';

async function bootstrap(): Promise<void> {
  const container = buildContainer(NATS_MONITOR_URL);

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'admin-service' }));
  app.use(createAdminRouter(container.resolve('adminController')));

  app.listen(Number(PORT), () => console.log(`[admin-service] corriendo en puerto ${PORT}`));
}

bootstrap().catch((err: unknown) => {
  console.error('[admin-service] Error fatal al iniciar:', err);
  process.exit(1);
});
