import type { ZodType } from "zod";
import { GetHealthUseCase } from "../application/health/GetHealthUseCase";
import { CreateKlaimUseCase } from "../application/klaim/CreateKlaimUseCase";
import { GetKlaimDetailUseCase } from "../application/klaim/GetKlaimDetailUseCase";
import { ListKlaimUseCase } from "../application/klaim/ListKlaimUseCase";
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
  CreateBatchPanganUseCase,
  DeleteBatchPanganUseCase,
  GetBatchPanganUseCase,
  ListBatchPanganUseCase,
  UpdateBatchPanganUseCase,
  UpsertBatchQcUseCase,
} from "../application/pangan/BatchUseCases";
import {
  GetKlaimOptionsUseCase,
  ListKriteriaKelayakanUseCase,
} from "../application/pangan/OptionsUseCases";
import type { IMasterRepository } from "../domain/master/ports/IMasterRepository";
import { BcryptPasswordHasher } from "../infrastructure/auth/BcryptPasswordHasher";
import { AUTH_COOKIE_NAME, JwtTokenService } from "../infrastructure/auth/JwtTokenService";
import { env } from "../infrastructure/config/env";
import { PrismaBatchPanganRepository } from "../infrastructure/database/PrismaBatchPanganRepository";
import { PrismaHealthRepository } from "../infrastructure/database/PrismaHealthRepository";
import { PrismaKlaimRepository } from "../infrastructure/database/PrismaKlaimRepository";
import {
  PrismaDonaturRepository,
  PrismaKategoriPanganRepository,
  PrismaKriteriaKelayakanRepository,
  PrismaMitraPenerimaRepository,
} from "../infrastructure/database/PrismaMasterRepositories";
import { prismaClient } from "../infrastructure/database/prismaClient";
import { BatchPanganController } from "../presentation/http/controllers/BatchPanganController";
import { HealthController } from "../presentation/http/controllers/HealthController";
import { KlaimController } from "../presentation/http/controllers/KlaimController";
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
  const batchRepository = new PrismaBatchPanganRepository(prismaClient);
  const klaimRepository = new PrismaKlaimRepository(prismaClient);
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
      batchPanganController: new BatchPanganController(
        new ListBatchPanganUseCase(batchRepository),
        new GetBatchPanganUseCase(batchRepository),
        new CreateBatchPanganUseCase(batchRepository),
        new UpdateBatchPanganUseCase(batchRepository),
        new DeleteBatchPanganUseCase(batchRepository),
        new UpsertBatchQcUseCase(batchRepository),
      ),
      klaimController: new KlaimController(
        new ListKlaimUseCase(klaimRepository),
        new GetKlaimDetailUseCase(klaimRepository),
        new CreateKlaimUseCase(klaimRepository),
      ),
    },
    middlewares: {
      authMiddleware: new AuthMiddleware(tokenService, AUTH_COOKIE_NAME),
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
