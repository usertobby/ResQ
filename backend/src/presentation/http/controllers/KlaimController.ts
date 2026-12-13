import type { Request, Response } from "express";
import type { IUseCase } from "../../../application/common/IUseCase";
import type { KlaimDetailOutput } from "../../../application/klaim/GetKlaimDetailUseCase";
import type { KlaimListOutput } from "../../../application/klaim/ListKlaimUseCase";
import type { TransitionKlaimInput } from "../../../application/klaim/TransitionKlaimUseCase";
import type { AuthUser } from "../../../domain/auth/AuthUser";
import { AppError } from "../../../domain/errors/AppError";
import type { KlaimDetailRecord } from "../../../domain/klaim/KlaimPangan";
import type { AksiKlaim } from "../../../domain/klaim/KlaimStateMachine";

function authenticatedActor(req: Request): AuthUser {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}

export class KlaimController {
  constructor(
    private readonly listUseCase: IUseCase<{ query: unknown; actor: AuthUser }, KlaimListOutput>,
    private readonly getDetailUseCase: IUseCase<{ id: unknown; actor: AuthUser }, KlaimDetailOutput>,
    private readonly createUseCase: IUseCase<{ body: unknown; actor: AuthUser }, KlaimDetailRecord>,
    private readonly approveUseCase: IUseCase<{ id: unknown; actor: AuthUser }, KlaimDetailOutput>,
    private readonly cancelUseCase: IUseCase<
      { id: unknown; body: unknown; actor: AuthUser },
      KlaimDetailOutput
    >,
    private readonly transitionUseCase: IUseCase<TransitionKlaimInput, KlaimDetailOutput>,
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

  private transition(aksi: AksiKlaim) {
    return async (req: Request, res: Response): Promise<void> => {
      res.json(
        await this.transitionUseCase.execute({
          id: req.params.id,
          aksi,
          body: req.body,
          actor: authenticatedActor(req),
        }),
      );
    };
  }

  verifikasi = this.transition("MULAI_VERIFIKASI");

  setujui = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.approveUseCase.execute({ id: req.params.id, actor: authenticatedActor(req) }));
  };

  tolak = this.transition("TOLAK");
  ambil = this.transition("KONFIRMASI_DIAMBIL");

  batalkan = async (req: Request, res: Response): Promise<void> => {
    res.json(
      await this.cancelUseCase.execute({
        id: req.params.id,
        body: req.body,
        actor: authenticatedActor(req),
      }),
    );
  };
}
