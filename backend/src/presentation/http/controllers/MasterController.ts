import type { Request, Response } from "express";
import type { IUseCase } from "../../../application/common/IUseCase";

export class MasterController {
  constructor(
    private readonly listUseCase: IUseCase<void, unknown[]>,
    private readonly getUseCase: IUseCase<unknown, unknown>,
    private readonly createUseCase: IUseCase<unknown, unknown>,
    private readonly updateUseCase: IUseCase<{ id: unknown; body: unknown }, unknown>,
    private readonly deleteUseCase: IUseCase<unknown, void>,
  ) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.listUseCase.execute());
  };

  get = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.getUseCase.execute(req.params.id));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.createUseCase.execute(req.body));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.updateUseCase.execute({ id: req.params.id, body: req.body }));
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.deleteUseCase.execute(req.params.id);
    res.status(204).end();
  };
}
