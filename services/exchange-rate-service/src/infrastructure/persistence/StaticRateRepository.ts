import type { RateRepository } from '../../domain/ports/RateRepository';
import { Rate } from '../../domain/entities/Rate';
import type { RateHistoryEntry } from '../../domain/entities/Rate';

export class StaticRateRepository implements RateRepository {
  private readonly currentRate = new Rate(3.72, 3.78, 'USD');

  async getCurrent(): Promise<Rate> {
    return this.currentRate;
  }

  async getHistory(days: number): Promise<RateHistoryEntry[]> {
    return Array.from({ length: days }, (_, i) => ({
      fecha: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
      compra: +(3.70 + Math.random() * 0.05).toFixed(3),
      venta: +(3.76 + Math.random() * 0.05).toFixed(3),
    }));
  }
}
