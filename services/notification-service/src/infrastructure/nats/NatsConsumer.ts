import { connect, StringCodec, AckPolicy, RetentionPolicy } from 'nats';
import type { JetStreamManager, Consumer } from 'nats';
import type { ProcessOrderCreatedUseCase } from '../../application/use-cases/ProcessOrderCreated';

const sc = StringCodec();

export class NatsConsumer {
  constructor(
    private readonly natsUrl: string,
    private readonly processOrderCreatedUseCase: ProcessOrderCreatedUseCase,
  ) {}

  async connect(retries = 10, delayMs = 3000): Promise<void> {
    for (let i = 1; i <= retries; i++) {
      try {
        const nc = await connect({ servers: this.natsUrl });
        console.log(`[notification-service] conectado a NATS en ${this.natsUrl}`);
        await this.setupJetStream(nc);
        return;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(`[notification-service] intento ${i}/${retries} fallido: ${message}`);
        if (i < retries) await new Promise((r) => setTimeout(r, delayMs));
      }
    }
    console.warn('[notification-service] no se pudo conectar a NATS, corriendo sin mensajería');
  }

  private async setupJetStream(nc: Awaited<ReturnType<typeof connect>>): Promise<void> {
    const jsm = await nc.jetstreamManager();

    await this.ensureStream(jsm, 'ORDERS', ['orders.*']);
    await this.ensureStream(jsm, 'CRISTIAN', ['CRISTIAN.*']);
    await this.ensureConsumer(jsm, 'ORDERS', 'notification-svc', 'orders.created');
    await this.ensureConsumer(jsm, 'CRISTIAN', 'CRISTIAN-EMPLEADO', 'CRISTIAN.*');

    const js = nc.jetstream();
    const ordersConsumer = await js.consumers.get('ORDERS', 'notification-svc');
    const cristianConsumer = await js.consumers.get('CRISTIAN', 'CRISTIAN-EMPLEADO');

    console.log('[notification-service] consumiendo mensajes de ORDERS y CRISTIAN');

    this.consumeOrders(ordersConsumer);
    this.consumeCristian(cristianConsumer);
  }

  private async ensureStream(
    jsm: JetStreamManager,
    name: string,
    subjects: string[],
  ): Promise<void> {
    try {
      await jsm.streams.add({
        name,
        subjects,
        retention: RetentionPolicy.Limits,
        max_msgs: 10000,
        max_age: 86400000000000,
      });
      console.log(`[notification-service] stream ${name} creado`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('stream name already in use')) throw err;
    }
  }

  private async ensureConsumer(
    jsm: JetStreamManager,
    stream: string,
    durableName: string,
    filterSubject: string,
  ): Promise<void> {
    try {
      await jsm.consumers.add(stream, {
        durable_name: durableName,
        ack_policy: AckPolicy.Explicit,
        filter_subject: filterSubject,
      });
      console.log(`[notification-service] consumer durable "${durableName}" registrado`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('consumer name already in use')) throw err;
      console.log(`[notification-service] consumer "${durableName}" ya existe, reconectando...`);
    }
  }

  private consumeOrders(consumer: Consumer): void {
    (async () => {
      const messages = await consumer.consume();
      for await (const msg of messages) {
        const order = JSON.parse(sc.decode(msg.data)) as {
          id: string;
          tipo: string;
          monto: number;
          moneda: string;
          tipoCambio: number;
        };
        await this.processOrderCreatedUseCase.execute({
          id: order.id,
          tipo: order.tipo,
          monto: order.monto,
          moneda: order.moneda,
          tipoCambio: order.tipoCambio,
          jetStreamSeq: msg.seq,
        });
        msg.ack();
      }
    })();
  }

  private consumeCristian(consumer: Consumer): void {
    (async () => {
      const messages = await consumer.consume();
      for await (const msg of messages) {
        const data = JSON.parse(sc.decode(msg.data)) as Record<string, unknown>;
        console.log('[notification-service] mensaje CRISTIAN recibido:', data);
        msg.ack();
      }
    })();
  }
}
