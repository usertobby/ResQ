import { GetHealthUseCase } from "../application/health/GetHealthUseCase";
import { BcryptPasswordHasher } from "../infrastructure/auth/BcryptPasswordHasher";
import { AUTH_COOKIE_NAME, JwtTokenService } from "../infrastructure/auth/JwtTokenService";
import { env } from "../infrastructure/config/env";
import { PrismaHealthRepository } from "../infrastructure/database/PrismaHealthRepository";
import { prismaClient } from "../infrastructure/database/prismaClient";
import { HealthController } from "../presentation/http/controllers/HealthController";
import { AuthMiddleware } from "../presentation/http/middlewares/AuthMiddleware";

// Composition Root (Manual Strict DI — satu-satunya file yang mengimpor adapter konkret infrastructure)
export function createContainer() {
  // Infrastructure adapters
  const healthRepository = new PrismaHealthRepository(prismaClient);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const passwordHasher = new BcryptPasswordHasher(10);

  // Application use-cases
  const getHealthUseCase = new GetHealthUseCase(healthRepository);

  // Presentation controllers & middlewares
  const healthController = new HealthController(getHealthUseCase);
  const authMiddleware = new AuthMiddleware(tokenService, AUTH_COOKIE_NAME);

  return {
    env,
    prismaClient,
    services: {
      tokenService,
      passwordHasher,
    },
    useCases: {
      getHealthUseCase,
    },
    controllers: {
      healthController,
    },
    middlewares: {
      authMiddleware,
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
