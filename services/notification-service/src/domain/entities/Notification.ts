export interface NotificationPlainObject {
  id: string;
  tipo: string;
  mensaje: string;
  ordenId: string;
  jetStreamSeq: number;
  enviadoEn: string;
}

export class Notification {
  private constructor(
    private readonly _id: string,
    private readonly _tipo: string,
    private readonly _mensaje: string,
    private readonly _ordenId: string,
    private readonly _jetStreamSeq: number,
    private readonly _enviadoEn: Date,
  ) {}

  static create(params: {
    tipo: string;
    mensaje: string;
    ordenId: string;
    jetStreamSeq: number;
  }): Notification {
    return new Notification(
      `NOTIF-${Date.now()}`,
      params.tipo,
      params.mensaje,
      params.ordenId,
      params.jetStreamSeq,
      new Date(),
    );
  }

  get id(): string {
    return this._id;
  }

  toPlainObject(): NotificationPlainObject {
    return {
      id: this._id,
      tipo: this._tipo,
      mensaje: this._mensaje,
      ordenId: this._ordenId,
      jetStreamSeq: this._jetStreamSeq,
      enviadoEn: this._enviadoEn.toISOString(),
    };
  }
}
