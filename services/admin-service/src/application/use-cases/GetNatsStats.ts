import type { NatsMonitorPort } from '../../domain/ports/NatsMonitorPort';
import type { NatsStats } from '../../domain/types/NatsStats';

export class GetNatsStatsUseCase {
  constructor(private readonly natsMonitor: NatsMonitorPort) {}

  async execute(): Promise<NatsStats> {
    return this.natsMonitor.getStats();
  }
}
