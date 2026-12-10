import type { ZodType } from "zod";
import { GetHealthUseCase } from "../application/health/GetHealthUseCase";
import {
  CreateMasterUseCase,
  DeleteMasterUseCase,
  GetMasterUseCase,
  ListMasterUseCase,
  UpdateMasterUseCase,
  donaturInput,
  kategoriInput,
  mitraInput,
} from "../application/master/MasterUseCases";
import {
  GetKlaimOptionsUseCase,
  ListKriteriaKelayakanUseCase,
} from "../application/pangan/OptionsUseCases";
import type { IMasterRepository } from "../domain/master/ports/IMasterRepository";
import { BcryptPasswordHasher } from "../infrastructure/auth/BcryptPasswordHasher";
import { AUTH_COOKIE_NAME, JwtTokenService } from "../infrastructure/auth/JwtTokenService";
import { env } from "../infrastructure/config/env";
import { PrismaHealthRepository } from "../infrastructure/database/PrismaHealthRepository";
import {
  PrismaDonaturRepository,
  PrismaKategoriPanganRepository,
  PrismaKriteriaKelayakanRepository,
  PrismaMitraPenerimaRepository,
} from "../infrastructure/database/PrismaMasterRepositories";
import { prismaClient } from "../infrastructure/database/prismaClient";
import { HealthController } from "../presentation/http/controllers/HealthController";
import { MasterController } from "../presentation/http/controllers/MasterController";
import { OptionsController } from "../presentation/http/controllers/OptionsController";
import { AuthMiddleware } from "../presentation/http/middlewares/AuthMiddleware";

function createMasterController<T extends { id: number }>(
  repository: IMasterRepository<T>,
  schema: ZodType<Omit<T, "id">>,
) {
  return new MasterController(
    new ListMasterUseCase(repository),
    new GetMasterUseCase(repository),
    new CreateMasterUseCase(repository, schema),
    new UpdateMasterUseCase(repository, schema),
    new DeleteMasterUseCase(repository),
  );
}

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
      kategoriController: createMasterController(
        new PrismaKategoriPanganRepository(prismaClient), kategoriInput,
      ),
      donaturController: createMasterController(
        new PrismaDonaturRepository(prismaClient), donaturInput,
      ),
      mitraController: createMasterController(
        new PrismaMitraPenerimaRepository(prismaClient), mitraInput,
      ),
    },
    middlewares: {
      authMiddleware: new AuthMiddleware(tokenService, AUTH_COOKIE_NAME),
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
