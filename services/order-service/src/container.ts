import { createContainer, asClass, asValue, InjectionMode } from 'awilix';
import { InMemoryOrderRepository } from './infrastructure/persistence/InMemoryOrderRepository';
import { NatsEventPublisher } from './infrastructure/nats/NatsEventPublisher';
import { CreateOrderUseCase } from './application/use-cases/CreateOrder';
import { GetOrdersUseCase } from './application/use-cases/GetOrders';
import { GetOrderByIdUseCase } from './application/use-cases/GetOrderById';
import { OrderController } from './infrastructure/http/OrderController';

export interface Cradle {
  natsUrl: string;
  orderRepository: InMemoryOrderRepository;
  eventPublisher: NatsEventPublisher;
  createOrderUseCase: CreateOrderUseCase;
  getOrdersUseCase: GetOrdersUseCase;
  getOrderByIdUseCase: GetOrderByIdUseCase;
  orderController: OrderController;
}

export function buildContainer(natsUrl: string) {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.CLASSIC });

  container.register({
    natsUrl:              asValue(natsUrl),
    orderRepository:      asClass(InMemoryOrderRepository).singleton(),
    eventPublisher:       asClass(NatsEventPublisher).singleton(),
    createOrderUseCase:   asClass(CreateOrderUseCase).singleton(),
    getOrdersUseCase:     asClass(GetOrdersUseCase).singleton(),
    getOrderByIdUseCase:  asClass(GetOrderByIdUseCase).singleton(),
    orderController:      asClass(OrderController).singleton(),
  });

  return container;
}
