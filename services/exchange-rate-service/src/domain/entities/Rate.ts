export interface RatePlainObject {
  compra: number;
  venta: number;
  moneda: string;
  actualizadoEn: string;
}

export interface RateHistoryEntry {
  fecha: string;
  compra: number;
  venta: number;
}

export class Rate {
  constructor(
    public readonly compra: number,
    public readonly venta: number,
    public readonly moneda: string,
  ) {}

  toPlainObject(): RatePlainObject {
    return {
      compra: this.compra,
      venta: this.venta,
      moneda: this.moneda,
      actualizadoEn: new Date().toISOString(),
    };
  }
}
