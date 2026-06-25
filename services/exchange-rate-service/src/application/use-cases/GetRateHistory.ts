import type { RateRepository } from '../../domain/ports/RateRepository';
import type { RateHistoryEntry } from '../../domain/entities/Rate';

export class GetRateHistoryUseCase {
  constructor(private readonly rateRepository: RateRepository) {}

  async execute(days = 7): Promise<RateHistoryEntry[]> {
    return this.rateRepository.getHistory(days);
  }
}
