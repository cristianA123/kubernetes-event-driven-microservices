import type { Request, Response } from 'express';
import type { GetCurrentRatesUseCase } from '../../application/use-cases/GetCurrentRates';
import type { GetRateHistoryUseCase } from '../../application/use-cases/GetRateHistory';

export class RateController {
  constructor(
    private readonly getCurrentRatesUseCase: GetCurrentRatesUseCase,
    private readonly getRateHistoryUseCase: GetRateHistoryUseCase,
  ) {}

  async current(_req: Request, res: Response): Promise<void> {
    const rates = await this.getCurrentRatesUseCase.execute();
    res.json(rates);
  }

  async history(_req: Request, res: Response): Promise<void> {
    const data = await this.getRateHistoryUseCase.execute();
    res.json(data);
  }
}
