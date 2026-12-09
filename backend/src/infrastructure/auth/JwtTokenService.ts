import jwt, { type SignOptions } from "jsonwebtoken";
import { AuthUser, type AuthUserProps } from "../../domain/auth/AuthUser";
import type { ITokenService } from "../../domain/auth/ports/ITokenService";
import { AppError } from "../../domain/errors/AppError";
import type { Env } from "../config/env";

export const AUTH_COOKIE_NAME = "resq_token";

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(payload: AuthUserProps): string {
    const options: SignOptions = {
      expiresIn: this.expiresIn as SignOptions["expiresIn"],
    };
    return jwt.sign(payload, this.secret, options);
  }

  verify(token: string): AuthUser {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload & AuthUserProps;
      return new AuthUser({
        id: decoded.id,
        nama: decoded.nama,
        email: decoded.email,
        role: decoded.role,
        donaturId: decoded.donaturId ?? null,
        mitraPenerimaId: decoded.mitraPenerimaId ?? null,
      });
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw AppError.unauthorized("Token tidak valid atau sudah kedaluwarsa.", "INVALID_TOKEN");
    }
  }
}

export function createAuthCookieOptions(nodeEnv: Env["NODE_ENV"]) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: nodeEnv === "production",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000,
  };
}
