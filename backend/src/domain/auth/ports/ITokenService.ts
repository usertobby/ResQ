import type { AuthUser, AuthUserProps } from "../AuthUser";

export interface ITokenService {
  sign(payload: AuthUserProps): string;
  verify(token: string): AuthUser;
}
