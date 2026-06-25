import http from 'http';
import type { NatsMonitorPort } from '../../domain/ports/NatsMonitorPort';
import type { NatsStats, StreamDetail } from '../../domain/types/NatsStats';

function fetchJson(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk: string) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

export class HttpNatsMonitor implements NatsMonitorPort {
  constructor(private readonly monitorUrl: string) {}

  async getStats(): Promise<NatsStats> {
    const [varz, jsz, connz] = await Promise.all([
      fetchJson(`${this.monitorUrl}/varz`),
      fetchJson(`${this.monitorUrl}/jsz?streams=true&consumers=true`),
      fetchJson(`${this.monitorUrl}/connz`),
    ]) as [Record<string, unknown>, Record<string, unknown>, Record<string, unknown>];

    const streamsDetail: StreamDetail[] = [];
    const accountDetails = (jsz['account_details'] as Array<{ stream_detail?: Array<{ name: string }> }>)?.[0];

    for (const stream of (accountDetails?.stream_detail ?? [])) {
      const detail = await fetchJson(
        `${this.monitorUrl}/jsz?stream=${stream.name}&consumers=true`,
      ).catch(() => null) as Record<string, unknown> | null;

      streamsDetail.push({
        name: stream.name,
        state: (detail?.['state'] ?? {}) as StreamDetail['state'],
        consumers: (detail?.['consumer_detail'] ?? []) as StreamDetail['consumers'],
      });
    }

    return { varz, jsz, connz, streamsDetail };
  }
}
