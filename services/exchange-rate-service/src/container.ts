import { createContainer, asClass, InjectionMode } from 'awilix';
import { StaticRateRepository } from './infrastructure/persistence/StaticRateRepository';
import { GetCurrentRatesUseCase } from './application/use-cases/GetCurrentRates';
import { GetRateHistoryUseCase } from './application/use-cases/GetRateHistory';
import { RateController } from './infrastructure/http/RateController';

export interface Cradle {
  rateRepository: StaticRateRepository;
  getCurrentRatesUseCase: GetCurrentRatesUseCase;
  getRateHistoryUseCase: GetRateHistoryUseCase;
  rateController: RateController;
}

export function buildContainer() {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.CLASSIC });

  container.register({
    rateRepository:         asClass(StaticRateRepository).singleton(),
    getCurrentRatesUseCase: asClass(GetCurrentRatesUseCase).singleton(),
    getRateHistoryUseCase:  asClass(GetRateHistoryUseCase).singleton(),
    rateController:         asClass(RateController).singleton(),
  });

  return container;
}
