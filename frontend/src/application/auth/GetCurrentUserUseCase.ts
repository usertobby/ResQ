import type { AuthUser } from "@/domain/auth/AuthTypes";
import type { IAuthRepository } from "@/domain/auth/ports/IAuthRepository";
import type { IUseCase } from "../common/IUseCase";

export class GetCurrentUserUseCase implements IUseCase<void, AuthUser | null> {
  constructor(private readonly authRepo: IAuthRepository) {}

  async execute(): Promise<AuthUser | null> {
    try {
      return await this.authRepo.getCurrentUser();
    } catch {
      return null;
    }
  }
}
