import { Notification } from '../../domain/entities/Notification';
import type { NotificationRepository } from '../../domain/ports/NotificationRepository';

export interface OrderCreatedPayload {
  id: string;
  tipo: string;
  monto: number;
  moneda: string;
  tipoCambio: number;
  jetStreamSeq: number;
}

export class ProcessOrderCreatedUseCase {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(payload: OrderCreatedPayload): Promise<void> {
    const notification = Notification.create({
      tipo: 'orden_creada',
      mensaje: `Nueva orden ${payload.id}: ${payload.tipo} de ${payload.monto} ${payload.moneda} a tipo ${payload.tipoCambio}`,
      ordenId: payload.id,
      jetStreamSeq: payload.jetStreamSeq,
    });

    await this.notificationRepository.save(notification);
    console.log(`[notification-service] ✓ ack seq:${payload.jetStreamSeq} → ${notification.toPlainObject().mensaje}`);
  }
}
