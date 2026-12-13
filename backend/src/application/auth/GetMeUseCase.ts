import type { AuthUser } from "../../domain/auth/AuthUser";
import type { IUserRepository, UserProfile } from "../../domain/auth/ports/IUserRepository";
import { AppError } from "../../domain/errors/AppError";
import type { IUseCase } from "../common/IUseCase";

export class GetMeUseCase implements IUseCase<AuthUser, UserProfile> {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(actor: AuthUser): Promise<UserProfile> {
    const profile = await this.userRepository.findById(actor.id);
    if (!profile) {
      throw AppError.unauthorized("Sesi pengguna tidak ditemukan.", "USER_NOT_FOUND");
    }
    return profile;
  }
}
