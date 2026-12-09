import type { AuthUser, LoginCredentials } from "@/domain/auth/AuthTypes";
import type { IAuthRepository } from "@/domain/auth/ports/IAuthRepository";
import type { IUseCase } from "../common/IUseCase";

export class LoginUseCase implements IUseCase<LoginCredentials, AuthUser> {
  constructor(private readonly authRepo: IAuthRepository) {}

  async execute(credentials: LoginCredentials): Promise<AuthUser> {
    const result = await this.authRepo.login(credentials);
    return result.user;
  }
}
