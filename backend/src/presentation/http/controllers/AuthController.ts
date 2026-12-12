import type { CookieOptions, Request, Response } from "express";
import type { IUseCase } from "../../../application/common/IUseCase";
import type { LoginResult } from "../../../application/auth/LoginUseCase";
import type { AuthUser } from "../../../domain/auth/AuthUser";
import type { UserProfile } from "../../../domain/auth/ports/IUserRepository";
import { AppError } from "../../../domain/errors/AppError";

export class AuthController {
  constructor(
    private readonly loginUseCase: IUseCase<unknown, LoginResult>,
    private readonly getMeUseCase: IUseCase<AuthUser, UserProfile>,
    private readonly cookieName: string,
    private readonly cookieOptions: CookieOptions,
  ) {}

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.loginUseCase.execute(req.body);
    res.cookie(this.cookieName, result.token, this.cookieOptions);
    res.json(result);
  };

  logout = (_req: Request, res: Response): void => {
    res.clearCookie(this.cookieName, this.cookieOptions);
    res.json({ message: "Logout berhasil." });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw AppError.unauthorized();
    const user = await this.getMeUseCase.execute(req.user);
    res.json({ user });
  };
}
