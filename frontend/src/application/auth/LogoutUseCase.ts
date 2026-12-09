import type { IAuthRepository } from "@/domain/auth/ports/IAuthRepository";
import type { IUseCase } from "../common/IUseCase";

export class LogoutUseCase implements IUseCase<void, void> {
  constructor(private readonly authRepo: IAuthRepository) {}

  async execute(): Promise<void> {
    await this.authRepo.logout();
  }
}
