import express from 'express';
import { HttpNatsMonitor } from './infrastructure/monitor/HttpNatsMonitor';
import { GetNatsStatsUseCase } from './application/use-cases/GetNatsStats';
import { AdminController } from './infrastructure/http/AdminController';
import { createAdminRouter } from './infrastructure/http/AdminRouter';

const PORT = process.env.PORT ?? '3000';
const NATS_MONITOR_URL = process.env.NATS_MONITOR_URL ?? 'http://nats-headless.messaging.svc.cluster.local:8222';

async function bootstrap(): Promise<void> {
  const natsMonitor = new HttpNatsMonitor(NATS_MONITOR_URL);
  const getNatsStats = new GetNatsStatsUseCase(natsMonitor);
  const controller = new AdminController(getNatsStats);

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'admin-service' });
  });

  app.use(createAdminRouter(controller));

  app.listen(Number(PORT), () => {
    console.log(`[admin-service] corriendo en puerto ${PORT}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error('[admin-service] Error fatal al iniciar:', err);
  process.exit(1);
});
