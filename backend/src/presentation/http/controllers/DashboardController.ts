import type { Request, Response } from "express";
import type { GetDashboardSummaryUseCase } from "../../../application/dashboard/GetDashboardSummaryUseCase";
import { AppError } from "../../../domain/errors/AppError";

export class DashboardController {
  constructor(private readonly summaryUseCase: GetDashboardSummaryUseCase) {}

  summary = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw AppError.unauthorized();
    res.json(await this.summaryUseCase.execute({ query: req.query, actor: req.user }));
  };
}
