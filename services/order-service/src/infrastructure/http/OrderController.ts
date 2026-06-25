import type { Request, Response } from 'express';
import type { CreateOrderUseCase } from '../../application/use-cases/CreateOrder';
import type { GetOrdersUseCase } from '../../application/use-cases/GetOrders';
import type { GetOrderByIdUseCase } from '../../application/use-cases/GetOrderById';
import type { EventPublisher } from '../../domain/ports/EventPublisher';
import type { OrderType } from '../../domain/entities/Order';

export class OrderController {
  constructor(
    private readonly createOrderUseCase: CreateOrderUseCase,
    private readonly getOrdersUseCase: GetOrdersUseCase,
    private readonly getOrderByIdUseCase: GetOrderByIdUseCase,
    private readonly eventPublisher: EventPublisher,
  ) {}

  async getAll(_req: Request, res: Response): Promise<void> {
    const { orders } = await this.getOrdersUseCase.execute();
    res.json(orders);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const { order } = await this.getOrderByIdUseCase.execute({ id: req.params.id });
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    res.json(order);
  }

  async create(req: Request, res: Response): Promise<void> {
    const { monto, moneda, tipo } = req.body as {
      monto: unknown;
      moneda?: string;
      tipo?: OrderType;
    };

    const montoNum = Number(monto);
    if (!monto || isNaN(montoNum) || montoNum <= 0) {
      res.status(400).json({ error: 'El campo monto es requerido y debe ser mayor a 0' });
      return;
    }

    try {
      const { order } = await this.createOrderUseCase.execute({
        monto: montoNum,
        moneda,
        tipo,
      });
      res.status(201).json(order);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error interno';
      res.status(400).json({ error: message });
    }
  }

  async createLegacy(_req: Request, res: Response): Promise<void> {
    const payload = { name: 'cristian', age: 35 };
    await this.eventPublisher.publishRawEvent('CRISTIAN.creado', payload);
    res.status(201).json(payload);
  }
}
