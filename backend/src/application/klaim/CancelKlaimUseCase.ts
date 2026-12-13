import type { AuthUser } from "../../domain/auth/AuthUser";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import type { IUseCase } from "../common/IUseCase";
import type { KlaimDetailOutput } from "./GetKlaimDetailUseCase";
import { TransitionKlaimUseCase } from "./TransitionKlaimUseCase";

export class CancelKlaimUseCase
  implements IUseCase<{ id: unknown; body: unknown; actor: AuthUser }, KlaimDetailOutput>
{
  private readonly transition: TransitionKlaimUseCase;

  constructor(repository: IKlaimRepository) {
    this.transition = new TransitionKlaimUseCase(repository);
  }

  execute({
    id,
    body,
    actor,
  }: {
    id: unknown;
    body: unknown;
    actor: AuthUser;
  }): Promise<KlaimDetailOutput> {
    return this.transition.execute({ id, aksi: "BATALKAN", body, actor });
  }
}
