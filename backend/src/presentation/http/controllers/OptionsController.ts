import type { Request, Response } from "express";
import type { IUseCase } from "../../../application/common/IUseCase";
import type { KlaimOptions } from "../../../application/pangan/OptionsUseCases";
import type { KriteriaKelayakan } from "../../../domain/master/MasterData";

export class OptionsController {
  constructor(
    private readonly getKlaimOptions: IUseCase<void, KlaimOptions>,
    private readonly listKriteria: IUseCase<void, KriteriaKelayakan[]>,
  ) {}

  klaim = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.getKlaimOptions.execute());
  };

  kriteria = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.listKriteria.execute());
  };
}
