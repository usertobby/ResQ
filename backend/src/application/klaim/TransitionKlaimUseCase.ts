import { z } from "zod";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import { KlaimEntity } from "../../domain/klaim/KlaimEntity";
import type { AksiKlaim } from "../../domain/klaim/KlaimStateMachine";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import { idParameter } from "../common/InputValidation";
import type { IUseCase } from "../common/IUseCase";
import {
  GetKlaimDetailUseCase,
  type KlaimDetailOutput,
} from "./GetKlaimDetailUseCase";

const transitionBody = z.object({
  alasanPenolakan: z.string().trim().max(1000).optional(),
  alasan: z.string().trim().max(1000).optional(),
  alasanPembatalan: z.string().trim().max(1000).optional(),
});

export interface TransitionKlaimInput {
  id: unknown;
  aksi: AksiKlaim;
  body: unknown;
  actor: AuthUser;
}

export class TransitionKlaimUseCase
  implements IUseCase<TransitionKlaimInput, KlaimDetailOutput>
{
  private readonly detailUseCase: GetKlaimDetailUseCase;

  constructor(private readonly repository: IKlaimRepository) {
    this.detailUseCase = new GetKlaimDetailUseCase(repository);
  }

  async execute({ id, aksi, body, actor }: TransitionKlaimInput): Promise<KlaimDetailOutput> {
    const klaimId = idParameter.parse(id);
    const klaim = await this.repository.findById(klaimId);
    if (!klaim) throw AppError.notFound("Klaim pangan tidak ditemukan.");

    const parsed = transitionBody.parse(body ?? {});
    const alasan =
      aksi === "TOLAK"
        ? (parsed.alasanPenolakan ?? parsed.alasan)
        : aksi === "BATALKAN"
          ? (parsed.alasan ?? parsed.alasanPembatalan)
          : parsed.alasan;
    const entity = new KlaimEntity({
      id: klaim.id,
      nomorKlaim: klaim.nomorKlaim,
      mitraPenerimaId: klaim.mitraPenerimaId,
      prioritas: klaim.prioritas,
      status: klaim.status,
    });
    entity.assertTransition(aksi, actor, alasan);

    await this.repository.transition({
      id: klaimId,
      actorId: actor.id,
      aksi,
      fromStatus: klaim.status,
      ...(alasan ? { alasan } : {}),
    });

    return this.detailUseCase.execute({ id, actor });
  }
}
