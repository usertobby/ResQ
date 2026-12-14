import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type { ReleaseOverdueResult } from "../../domain/klaim/KlaimPangan";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import type { IUseCase } from "../common/IUseCase";

export class ReleaseOverdueKlaimUseCase
  implements IUseCase<{ actor: AuthUser }, ReleaseOverdueResult>
{
  constructor(private readonly repository: IKlaimRepository) {}

  async execute({ actor }: { actor: AuthUser }): Promise<ReleaseOverdueResult> {
    if (!actor.isAdmin()) {
      throw AppError.forbidden(
        "Hanya admin food bank yang dapat melepaskan klaim melewati tenggat.",
        "ROLE_NOT_ALLOWED",
      );
    }
    return this.repository.releaseOverduePickups(actor.id);
  }

  executeSystemSweep(): Promise<ReleaseOverdueResult> {
    return this.repository.releaseOverduePickups();
  }
}
