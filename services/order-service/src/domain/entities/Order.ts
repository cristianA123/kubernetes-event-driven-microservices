import { OrderId } from '../value-objects/OrderId';
import { Money } from '../value-objects/Money';
import { ExchangeRate } from '../value-objects/ExchangeRate';

export type OrderStatus = 'pendiente' | 'completada' | 'cancelada';
export type OrderType = 'compra' | 'venta';

export interface OrderProps {
  id: OrderId;
  money: Money;
  type: OrderType;
  exchangeRate: ExchangeRate;
  total: number;
  status: OrderStatus;
  createdAt: Date;
}

export interface OrderPlainObject {
  id: string;
  monto: number;
  moneda: string;
  tipo: OrderType;
  tipoCambio: number;
  total: number;
  estado: OrderStatus;
  creadoEn: string;
}

export class Order {
  private readonly _id: OrderId;
  private readonly _money: Money;
  private readonly _type: OrderType;
  private readonly _exchangeRate: ExchangeRate;
  private readonly _total: number;
  private _status: OrderStatus;
  private readonly _createdAt: Date;

  private constructor(props: OrderProps) {
    this._id = props.id;
    this._money = props.money;
    this._type = props.type;
    this._exchangeRate = props.exchangeRate;
    this._total = props.total;
    this._status = props.status;
    this._createdAt = props.createdAt;
  }

  static create(monto: number, moneda: string, tipo: OrderType): Order {
    if (monto <= 0) {
      throw new Error('El campo monto es requerido y debe ser mayor a 0');
    }

    const id = OrderId.generate();
    const money = new Money(monto, moneda);
    const exchangeRate = ExchangeRate.forType(tipo);
    const total = parseFloat((monto * exchangeRate.value).toFixed(2));

    return new Order({
      id,
      money,
      type: tipo,
      exchangeRate,
      total,
      status: 'pendiente',
      createdAt: new Date(),
    });
  }

  static reconstitute(props: OrderProps): Order {
    return new Order(props);
  }

  get id(): OrderId { return this._id; }
  get money(): Money { return this._money; }
  get type(): OrderType { return this._type; }
  get exchangeRate(): ExchangeRate { return this._exchangeRate; }
  get total(): number { return this._total; }
  get status(): OrderStatus { return this._status; }
  get createdAt(): Date { return this._createdAt; }

  toPlainObject(): OrderPlainObject {
    return {
      id: this._id.value,
      monto: this._money.amount,
      moneda: this._money.currency,
      tipo: this._type,
      tipoCambio: this._exchangeRate.value,
      total: this._total,
      estado: this._status,
      creadoEn: this._createdAt.toISOString(),
    };
  }
}
