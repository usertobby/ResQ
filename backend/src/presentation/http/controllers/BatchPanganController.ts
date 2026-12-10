import type { Request, Response } from "express";
import type {
  CreateBatchPanganUseCase,
  DeleteBatchPanganUseCase,
  GetBatchPanganUseCase,
  ListBatchPanganUseCase,
  UpdateBatchPanganUseCase,
  UpsertBatchQcUseCase,
} from "../../../application/pangan/BatchUseCases";
import { AppError } from "../../../domain/errors/AppError";

function authenticatedActor(req: Request) {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}

export class BatchPanganController {
  constructor(
    private readonly listUseCase: ListBatchPanganUseCase,
    private readonly getUseCase: GetBatchPanganUseCase,
    private readonly createUseCase: CreateBatchPanganUseCase,
    private readonly updateUseCase: UpdateBatchPanganUseCase,
    private readonly deleteUseCase: DeleteBatchPanganUseCase,
    private readonly upsertQcUseCase: UpsertBatchQcUseCase,
  ) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.listUseCase.execute({ query: req.query, actor: authenticatedActor(req) }));
  };

  get = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.getUseCase.execute({ id: req.params.id, actor: authenticatedActor(req) }));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const batch = await this.createUseCase.execute({ body: req.body, actor: authenticatedActor(req) });
    res.status(201).json(batch);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const batch = await this.updateUseCase.execute({
      id: req.params.id,
      body: req.body,
      actor: authenticatedActor(req),
    });
    res.json(batch);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.deleteUseCase.execute({ id: req.params.id, actor: authenticatedActor(req) });
    res.status(204).end();
  };

  upsertQc = async (req: Request, res: Response): Promise<void> => {
    const batch = await this.upsertQcUseCase.execute({
      id: req.params.id,
      body: req.body,
      actor: authenticatedActor(req),
      qcRevision: req.get("X-QC-Revision"),
    });
    res.json(batch);
  };
}
