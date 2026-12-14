import type { ZodType } from "zod";
import { GetMeUseCase } from "../application/auth/GetMeUseCase";
import { LoginUseCase } from "../application/auth/LoginUseCase";
import { GetDashboardSummaryUseCase } from "../application/dashboard/GetDashboardSummaryUseCase";
import { GetHealthUseCase } from "../application/health/GetHealthUseCase";
import { ApproveKlaimUseCase } from "../application/klaim/ApproveKlaimUseCase";
import { CancelKlaimUseCase } from "../application/klaim/CancelKlaimUseCase";
import { CreateKlaimUseCase } from "../application/klaim/CreateKlaimUseCase";
import { GetKlaimDetailUseCase } from "../application/klaim/GetKlaimDetailUseCase";
import { ListKlaimUseCase } from "../application/klaim/ListKlaimUseCase";
import { PickupKlaimUseCase } from "../application/klaim/PickupKlaimUseCase";
import { RejectKlaimUseCase } from "../application/klaim/RejectKlaimUseCase";
import { ReleaseOverdueKlaimUseCase } from "../application/klaim/ReleaseOverdueKlaimUseCase";
import { VerifyKlaimUseCase } from "../application/klaim/VerifyKlaimUseCase";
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
import {
  AUTH_COOKIE_NAME,
  JwtTokenService,
  createAuthCookieOptions,
} from "../infrastructure/auth/JwtTokenService";
import { env } from "../infrastructure/config/env";
import { PrismaBatchPanganRepository } from "../infrastructure/database/PrismaBatchPanganRepository";
import { PrismaDashboardRepository } from "../infrastructure/database/PrismaDashboardRepository";
import { PrismaHealthRepository } from "../infrastructure/database/PrismaHealthRepository";
import { PrismaKlaimRepository } from "../infrastructure/database/PrismaKlaimRepository";
import {
  PrismaDonaturRepository,
  PrismaKategoriPanganRepository,
  PrismaKriteriaKelayakanRepository,
  PrismaMitraPenerimaRepository,
} from "../infrastructure/database/PrismaMasterRepositories";
import { PrismaUserRepository } from "../infrastructure/database/PrismaUserRepository";
import { prismaClient } from "../infrastructure/database/prismaClient";
import { AuthController } from "../presentation/http/controllers/AuthController";
import { BatchPanganController } from "../presentation/http/controllers/BatchPanganController";
import { DashboardController } from "../presentation/http/controllers/DashboardController";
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
  const userRepository = new PrismaUserRepository(prismaClient);
  const batchRepository = new PrismaBatchPanganRepository(prismaClient);
  const klaimRepository = new PrismaKlaimRepository(prismaClient);
  const dashboardRepository = new PrismaDashboardRepository(prismaClient);
  const kriteriaRepository = new PrismaKriteriaKelayakanRepository(prismaClient);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const passwordHasher = new BcryptPasswordHasher(10);

  const getHealthUseCase = new GetHealthUseCase(healthRepository);
  const loginUseCase = new LoginUseCase(userRepository, passwordHasher, tokenService);
  const getMeUseCase = new GetMeUseCase(userRepository);
  const releaseOverdueUseCase = new ReleaseOverdueKlaimUseCase(klaimRepository);

  return {
    env,
    prismaClient,
    services: {
      tokenService,
      passwordHasher,
    },
    useCases: {
      getHealthUseCase,
      releaseOverdueUseCase,
    },
    controllers: {
      healthController: new HealthController(getHealthUseCase),
      authController: new AuthController(
        loginUseCase,
        getMeUseCase,
        AUTH_COOKIE_NAME,
        createAuthCookieOptions(env.NODE_ENV),
      ),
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
        new VerifyKlaimUseCase(klaimRepository),
        new ApproveKlaimUseCase(klaimRepository),
        new RejectKlaimUseCase(klaimRepository),
        new PickupKlaimUseCase(klaimRepository),
        new CancelKlaimUseCase(klaimRepository),
        releaseOverdueUseCase,
      ),
      dashboardController: new DashboardController(
        new GetDashboardSummaryUseCase(dashboardRepository),
      ),
    },
    middlewares: {
      authMiddleware: new AuthMiddleware(tokenService, AUTH_COOKIE_NAME),
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
