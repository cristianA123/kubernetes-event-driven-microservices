import express from 'express';
import { InMemoryOrderRepository } from './infrastructure/persistence/InMemoryOrderRepository';
import { NatsEventPublisher } from './infrastructure/nats/NatsEventPublisher';
import { CreateOrderUseCase } from './application/use-cases/CreateOrder';
import { GetOrdersUseCase } from './application/use-cases/GetOrders';
import { GetOrderByIdUseCase } from './application/use-cases/GetOrderById';
import { OrderController } from './infrastructure/http/OrderController';
import { createOrderRouter } from './infrastructure/http/OrderRouter';

const PORT = process.env.PORT ?? '3002';
const NATS_URL = process.env.NATS_URL ?? 'nats://localhost:4222';

async function bootstrap(): Promise<void> {
  // Adaptadores de salida (driven adapters)
  const orderRepository = new InMemoryOrderRepository();
  const eventPublisher = new NatsEventPublisher(NATS_URL);

  await eventPublisher.connect();

  // Casos de uso (application layer)
  const createOrderUseCase = new CreateOrderUseCase(orderRepository, eventPublisher);
  const getOrdersUseCase = new GetOrdersUseCase(orderRepository);
  const getOrderByIdUseCase = new GetOrderByIdUseCase(orderRepository);

  // Adaptador de entrada (driving adapter)
  const controller = new OrderController(
    createOrderUseCase,
    getOrdersUseCase,
    getOrderByIdUseCase,
    eventPublisher,
  );

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'order-service' });
  });

  app.use(createOrderRouter(controller));

  app.listen(Number(PORT), () => {
    console.log(`[order-service] corriendo en puerto ${PORT}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error('[order-service] Error fatal al iniciar:', err);
  process.exit(1);
});
