import type { AuthUser, LoginCredentials, LoginResult } from "../AuthTypes";

export interface IAuthRepository {
  getCurrentUser(): Promise<AuthUser>;
  login(credentials: LoginCredentials): Promise<LoginResult>;
  logout(): Promise<void>;
}
