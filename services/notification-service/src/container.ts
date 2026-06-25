import { createContainer, asClass, asValue, InjectionMode } from 'awilix';
import { InMemoryNotificationRepository } from './infrastructure/persistence/InMemoryNotificationRepository';
import { NatsConsumer } from './infrastructure/nats/NatsConsumer';
import { ProcessOrderCreatedUseCase } from './application/use-cases/ProcessOrderCreated';
import { GetNotificationsUseCase } from './application/use-cases/GetNotifications';
import { NotificationController } from './infrastructure/http/NotificationController';

export interface Cradle {
  natsUrl: string;
  notificationRepository: InMemoryNotificationRepository;
  processOrderCreatedUseCase: ProcessOrderCreatedUseCase;
  getNotificationsUseCase: GetNotificationsUseCase;
  natsConsumer: NatsConsumer;
  notificationController: NotificationController;
}

export function buildContainer(natsUrl: string) {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.CLASSIC });

  container.register({
    natsUrl:                    asValue(natsUrl),
    notificationRepository:     asClass(InMemoryNotificationRepository).singleton(),
    processOrderCreatedUseCase: asClass(ProcessOrderCreatedUseCase).singleton(),
    getNotificationsUseCase:    asClass(GetNotificationsUseCase).singleton(),
    natsConsumer:               asClass(NatsConsumer).singleton(),
    notificationController:     asClass(NotificationController).singleton(),
  });

  return container;
}
