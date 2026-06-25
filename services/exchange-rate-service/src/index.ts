import express from 'express';
import { buildContainer } from './container';
import { createRateRouter } from './infrastructure/http/RateRouter';

const PORT = process.env.PORT ?? '3001';

async function bootstrap(): Promise<void> {
  const container = buildContainer();

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'exchange-rate-service' }));
  app.use(createRateRouter(container.resolve('rateController')));

  app.listen(Number(PORT), () => console.log(`[exchange-rate-service] corriendo en puerto ${PORT}`));
}

bootstrap().catch((err: unknown) => {
  console.error('[exchange-rate-service] Error fatal al iniciar:', err);
  process.exit(1);
});
