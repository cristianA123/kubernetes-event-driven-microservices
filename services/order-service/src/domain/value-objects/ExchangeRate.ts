import type { OrderType } from '../entities/Order';

const RATES: Record<OrderType, number> = {
  compra: 3.72,
  venta: 3.78,
};

export class ExchangeRate {
  private readonly _value: number;
  private readonly _type: OrderType;

  constructor(value: number, type: OrderType) {
    if (value <= 0) {
      throw new Error('El tipo de cambio debe ser mayor a 0');
    }
    this._value = value;
    this._type = type;
  }

  static forType(type: OrderType): ExchangeRate {
    const rate = RATES[type];
    if (rate === undefined) {
      throw new Error(`Tipo de operación inválido: ${type}`);
    }
    return new ExchangeRate(rate, type);
  }

  get value(): number {
    return this._value;
  }

  get type(): OrderType {
    return this._type;
  }
}
