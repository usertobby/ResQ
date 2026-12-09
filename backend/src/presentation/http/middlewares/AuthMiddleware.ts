import type { NextFunction, Request, Response } from "express";
import type { AuthUser } from "../../../domain/auth/AuthUser";
import type { Role } from "../../../domain/auth/Role";
import type { ITokenService } from "../../../domain/auth/ports/ITokenService";
import { AppError } from "../../../domain/errors/AppError";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export class AuthMiddleware {
  constructor(
    private readonly tokenService: ITokenService,
    private readonly cookieName = "resq_token",
  ) {}

  authenticate = (req: Request, _res: Response, next: NextFunction): void => {
    const cookieToken = req.cookies?.[this.cookieName] as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      return next(AppError.unauthorized("Sesi login tidak ditemukan."));
    }

    try {
      req.user = this.tokenService.verify(token);
      return next();
    } catch (err) {
      return next(err);
    }
  };

  authorize = (...allowedRoles: Role[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
      if (!req.user) {
        return next(AppError.unauthorized());
      }
      if (!allowedRoles.includes(req.user.role)) {
        return next(
          AppError.forbidden(`Akses ditolak. Peran yang diizinkan: ${allowedRoles.join(", ")}.`),
        );
      }
      return next();
    };
  };
}
