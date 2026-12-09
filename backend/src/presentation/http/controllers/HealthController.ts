import type { Request, Response } from "express";
import type { IUseCase } from "../../../application/common/IUseCase";
import type { HealthOutput } from "../../../application/health/GetHealthUseCase";

export class HealthController {
  constructor(private readonly getHealthUseCase: IUseCase<void, HealthOutput>) {}

  check = async (_req: Request, res: Response): Promise<void> => {
    const report = await this.getHealthUseCase.execute();
    res.status(report.status === "ok" ? 200 : 503).json(report);
  };
}
