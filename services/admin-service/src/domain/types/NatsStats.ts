export interface StreamState {
  messages: number;
  bytes: number;
  first_ts?: string;
  last_ts?: string;
  consumer_count: number;
}

export interface ConsumerDetail {
  name?: string;
  num_pending?: number;
  num_redelivered?: number;
  num_ack_pending?: number;
}

export interface StreamDetail {
  name: string;
  state: StreamState;
  consumers: ConsumerDetail[];
}

export interface NatsStats {
  varz: Record<string, unknown>;
  jsz: Record<string, unknown>;
  connz: Record<string, unknown>;
  streamsDetail: StreamDetail[];
}
