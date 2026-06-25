import { createContainer, asClass, asValue, InjectionMode } from 'awilix';
import { HttpNatsMonitor } from './infrastructure/monitor/HttpNatsMonitor';
import { GetNatsStatsUseCase } from './application/use-cases/GetNatsStats';
import { AdminController } from './infrastructure/http/AdminController';

export interface Cradle {
  monitorUrl: string;
  natsMonitor: HttpNatsMonitor;
  getNatsStatsUseCase: GetNatsStatsUseCase;
  adminController: AdminController;
}

export function buildContainer(monitorUrl: string) {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.CLASSIC });

  container.register({
    monitorUrl:         asValue(monitorUrl),
    natsMonitor:        asClass(HttpNatsMonitor).singleton(),
    getNatsStatsUseCase: asClass(GetNatsStatsUseCase).singleton(),
    adminController:    asClass(AdminController).singleton(),
  });

  return container;
}
