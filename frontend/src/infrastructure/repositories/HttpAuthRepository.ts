import type { AuthUser, LoginCredentials, LoginResult } from "@/domain/auth/AuthTypes";
import type { IAuthRepository } from "@/domain/auth/ports/IAuthRepository";
import type { IHttpClient } from "../http/IHttpClient";

export class HttpAuthRepository implements IAuthRepository {
  constructor(private readonly http: IHttpClient) {}

  async getCurrentUser(): Promise<AuthUser> {
    const res = await this.http.request<{ user: AuthUser }>("/auth/me", { method: "GET" });
    return res.user;
  }

  login(credentials: LoginCredentials): Promise<LoginResult> {
    return this.http.request<LoginResult>("/auth/login", {
      method: "POST",
      body: credentials,
    });
  }

  async logout(): Promise<void> {
    await this.http.request<{ message: string }>("/auth/logout", { method: "POST" });
  }
}
