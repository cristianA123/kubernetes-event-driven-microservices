import type { Request, Response } from 'express';
import type { GetNatsStatsUseCase } from '../../application/use-cases/GetNatsStats';
import { panelHtml } from './panelHtml';

export class AdminController {
  constructor(private readonly getNatsStatsUseCase: GetNatsStatsUseCase) {}

  async stats(_req: Request, res: Response): Promise<void> {
    try {
      const data = await this.getNatsStatsUseCase.execute();
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      res.status(500).json({ error: message });
    }
  }

  panel(_req: Request, res: Response): void {
    res.send(panelHtml());
  }
}
