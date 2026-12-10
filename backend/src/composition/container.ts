import { GetHealthUseCase } from "../application/health/GetHealthUseCase";
import {
  GetKlaimOptionsUseCase,
  ListKriteriaKelayakanUseCase,
} from "../application/pangan/OptionsUseCases";
import { BcryptPasswordHasher } from "../infrastructure/auth/BcryptPasswordHasher";
import { AUTH_COOKIE_NAME, JwtTokenService } from "../infrastructure/auth/JwtTokenService";
import { env } from "../infrastructure/config/env";
import { PrismaHealthRepository } from "../infrastructure/database/PrismaHealthRepository";
import {
  PrismaKriteriaKelayakanRepository,
} from "../infrastructure/database/PrismaMasterRepositories";
import { prismaClient } from "../infrastructure/database/prismaClient";
import { HealthController } from "../presentation/http/controllers/HealthController";
import { OptionsController } from "../presentation/http/controllers/OptionsController";
import { AuthMiddleware } from "../presentation/http/middlewares/AuthMiddleware";

export function createContainer() {
  const healthRepository = new PrismaHealthRepository(prismaClient);
  const kriteriaRepository = new PrismaKriteriaKelayakanRepository(prismaClient);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const passwordHasher = new BcryptPasswordHasher(10);

  const getHealthUseCase = new GetHealthUseCase(healthRepository);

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
      healthController: new HealthController(getHealthUseCase),
      optionsController: new OptionsController(
        new GetKlaimOptionsUseCase(),
        new ListKriteriaKelayakanUseCase(kriteriaRepository),
      ),
    },
    middlewares: {
      authMiddleware: new AuthMiddleware(tokenService, AUTH_COOKIE_NAME),
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
