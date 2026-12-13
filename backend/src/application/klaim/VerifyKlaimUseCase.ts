import type { AuthUser } from "../../domain/auth/AuthUser";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import type { IUseCase } from "../common/IUseCase";
import type { KlaimDetailOutput } from "./GetKlaimDetailUseCase";
import { TransitionKlaimUseCase } from "./TransitionKlaimUseCase";

export class VerifyKlaimUseCase
  implements IUseCase<{ id: unknown; actor: AuthUser }, KlaimDetailOutput>
{
  private readonly transition: TransitionKlaimUseCase;

  constructor(repository: IKlaimRepository) {
    this.transition = new TransitionKlaimUseCase(repository);
  }

  execute({ id, actor }: { id: unknown; actor: AuthUser }): Promise<KlaimDetailOutput> {
    return this.transition.execute({ id, aksi: "MULAI_VERIFIKASI", body: {}, actor });
  }
}
