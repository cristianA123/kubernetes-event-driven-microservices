import express from 'express';
import { StaticRateRepository } from './infrastructure/persistence/StaticRateRepository';
import { GetCurrentRatesUseCase } from './application/use-cases/GetCurrentRates';
import { GetRateHistoryUseCase } from './application/use-cases/GetRateHistory';
import { RateController } from './infrastructure/http/RateController';
import { createRateRouter } from './infrastructure/http/RateRouter';

const PORT = process.env.PORT ?? '3001';

async function bootstrap(): Promise<void> {
  const rateRepository = new StaticRateRepository();
  const getCurrentRates = new GetCurrentRatesUseCase(rateRepository);
  const getRateHistory = new GetRateHistoryUseCase(rateRepository);
  const controller = new RateController(getCurrentRates, getRateHistory);

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'exchange-rate-service' });
  });

  app.use(createRateRouter(controller));

  app.listen(Number(PORT), () => {
    console.log(`[exchange-rate-service] corriendo en puerto ${PORT}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error('[exchange-rate-service] Error fatal al iniciar:', err);
  process.exit(1);
});
