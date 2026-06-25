import { connect, StringCodec, RetentionPolicy } from 'nats';
import type { JetStreamClient, NatsConnection } from 'nats';
import type { EventPublisher } from '../../domain/ports/EventPublisher';
import type { Order } from '../../domain/entities/Order';

const sc = StringCodec();

export class NatsEventPublisher implements EventPublisher {
  private js: JetStreamClient | null = null;
  private readonly natsUrl: string;

  constructor(natsUrl: string) {
    this.natsUrl = natsUrl;
  }

  async connect(): Promise<void> {
    try {
      const nc: NatsConnection = await connect({ servers: this.natsUrl });
      const jsm = await nc.jetstreamManager();

      try {
        await jsm.streams.add({
          name: 'ORDERS',
          subjects: ['orders.*'],
          retention: RetentionPolicy.Limits,
          max_msgs: 10000,
          max_age: 86400000000000,
        });
        console.log('[order-service] stream ORDERS creado en JetStream');
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes('stream name already in use')) {
          console.log('[order-service] stream ORDERS ya existe');
        } else {
          throw err;
        }
      }

      this.js = nc.jetstream();
      console.log(`[order-service] conectado a NATS en ${this.natsUrl}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[order-service] NATS no disponible: ${message}`);
    }
  }

  async publishOrderCreated(order: Order): Promise<void> {
    if (!this.js) return;
    const payload = order.toPlainObject();
    const pubAck = await this.js.publish(
      'orders.created',
      sc.encode(JSON.stringify(payload)),
    );
    console.log(`[order-service] evento JetStream publicado → orders.created | seq:${pubAck.seq} | ${payload.id}`);
  }

  async publishRawEvent(subject: string, payload: unknown): Promise<void> {
    if (!this.js) return;
    const pubAck = await this.js.publish(subject, sc.encode(JSON.stringify(payload)));
    console.log(`[order-service] evento JetStream publicado → ${subject} | seq:${pubAck.seq}`);
  }
}
