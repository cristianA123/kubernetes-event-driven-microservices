import type { RateRepository } from '../../domain/ports/RateRepository';
import type { RatePlainObject } from '../../domain/entities/Rate';

export class GetCurrentRatesUseCase {
  constructor(private readonly rateRepository: RateRepository) {}

  async execute(): Promise<RatePlainObject> {
    const rate = await this.rateRepository.getCurrent();
    return rate.toPlainObject();
  }
}
