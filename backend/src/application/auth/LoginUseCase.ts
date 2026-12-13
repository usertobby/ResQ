import { z } from "zod";
import { AuthUser, type AuthUserProps } from "../../domain/auth/AuthUser";
import type { IPasswordHasher } from "../../domain/auth/ports/IPasswordHasher";
import type { ITokenService } from "../../domain/auth/ports/ITokenService";
import type { IUserRepository } from "../../domain/auth/ports/IUserRepository";
import { AppError } from "../../domain/errors/AppError";
import type { IUseCase } from "../common/IUseCase";

const loginInput = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
});

export interface LoginResult {
  token: string;
  user: AuthUserProps;
}

export class LoginUseCase implements IUseCase<unknown, LoginResult> {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(body: unknown): Promise<LoginResult> {
    const { email, password } = loginInput.parse(body);
    const userRecord = await this.userRepository.findByEmail(email);

    if (!userRecord || !(await this.passwordHasher.compare(password, userRecord.passwordHash))) {
      throw AppError.unauthorized("Email atau password salah.", "INVALID_CREDENTIALS");
    }

    const user = new AuthUser(userRecord).toProps();
    return { token: this.tokenService.sign(user), user };
  }
}
