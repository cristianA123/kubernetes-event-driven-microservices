import type { Rate, RateHistoryEntry } from '../entities/Rate';

export interface RateRepository {
  getCurrent(): Promise<Rate>;
  getHistory(days: number): Promise<RateHistoryEntry[]>;
}
