import type { Request, Response } from "express";
import type { IUseCase } from "../../../application/common/IUseCase";
import type { KlaimDetailOutput } from "../../../application/klaim/GetKlaimDetailUseCase";
import type { KlaimListOutput } from "../../../application/klaim/ListKlaimUseCase";
import type { AuthUser } from "../../../domain/auth/AuthUser";
import { AppError } from "../../../domain/errors/AppError";
import type { KlaimDetailRecord } from "../../../domain/klaim/KlaimPangan";

function authenticatedActor(req: Request): AuthUser {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}

export class KlaimController {
  constructor(
    private readonly listUseCase: IUseCase<{ query: unknown; actor: AuthUser }, KlaimListOutput>,
    private readonly getDetailUseCase: IUseCase<{ id: unknown; actor: AuthUser }, KlaimDetailOutput>,
    private readonly createUseCase: IUseCase<{ body: unknown; actor: AuthUser }, KlaimDetailRecord>,
  ) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.listUseCase.execute({ query: req.query, actor: authenticatedActor(req) }));
  };

  detail = async (req: Request, res: Response): Promise<void> => {
    res.json(
      await this.getDetailUseCase.execute({ id: req.params.id, actor: authenticatedActor(req) }),
    );
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const created = await this.createUseCase.execute({
      body: req.body,
      actor: authenticatedActor(req),
    });
    res.status(201).json(created);
  };
}
