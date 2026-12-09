import { GetCurrentUserUseCase } from "@/application/auth/GetCurrentUserUseCase";
import { LoginUseCase } from "@/application/auth/LoginUseCase";
import { LogoutUseCase } from "@/application/auth/LogoutUseCase";
import { PUBLIC_API_URL } from "@/infrastructure/config/env";
import { FetchHttpClient } from "@/infrastructure/http/FetchHttpClient";
import { HttpAuthRepository } from "@/infrastructure/repositories/HttpAuthRepository";

// Client Composition Root (aman diimpor dari Client Components)
const httpClient = new FetchHttpClient(PUBLIC_API_URL);
const authRepository = new HttpAuthRepository(httpClient);

export const clientContainer = {
  useCases: {
    getCurrentUser: new GetCurrentUserUseCase(authRepository),
    login: new LoginUseCase(authRepository),
    logout: new LogoutUseCase(authRepository),
  },
};
