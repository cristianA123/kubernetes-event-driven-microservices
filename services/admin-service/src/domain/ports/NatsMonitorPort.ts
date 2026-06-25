import type { NatsStats } from '../types/NatsStats';

export interface NatsMonitorPort {
  getStats(): Promise<NatsStats>;
}
