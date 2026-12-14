import { GetCurrentUserUseCase } from "@/application/auth/GetCurrentUserUseCase";
import { LoginUseCase } from "@/application/auth/LoginUseCase";
import { LogoutUseCase } from "@/application/auth/LogoutUseCase";
import { GetDashboardSummaryUseCase } from "@/application/dashboard/GetDashboardSummaryUseCase";
import { CreateKlaimUseCase } from "@/application/klaim/CreateKlaimUseCase";
import {
  ApproveKlaimUseCase,
  CancelKlaimUseCase,
  GetKlaimDetailUseCase,
  PickupKlaimUseCase,
  RejectKlaimUseCase,
  VerifyKlaimUseCase,
} from "@/application/klaim/KlaimDetailUseCases";
import { ListKlaimUseCase } from "@/application/klaim/ListKlaimUseCase";
import {
  CreateMasterUseCase,
  DeleteMasterUseCase,
  ListMasterUseCase,
  UpdateMasterUseCase,
} from "@/application/master/MasterUseCases";
import {
  GetKlaimOptionsUseCase,
  GetKriteriaKelayakanUseCase,
  GetMasterSelectOptionsUseCase,
} from "@/application/options/OptionsUseCases";
import {
  CreateBatchUseCase,
  DeleteBatchUseCase,
  GetBatchKriteriaUseCase,
  GetBatchOptionsUseCase,
  ListBatchUseCase,
  UpdateBatchUseCase,
  UpsertBatchQcUseCase,
} from "@/application/pangan/BatchUseCases";
import type { IMasterRepository } from "@/domain/master/ports/IMasterRepository";
import { PUBLIC_API_URL } from "@/infrastructure/config/env";
import { FetchHttpClient } from "@/infrastructure/http/FetchHttpClient";
import { HttpAuthRepository } from "@/infrastructure/repositories/HttpAuthRepository";
import { HttpBatchRepository } from "@/infrastructure/repositories/HttpBatchRepository";
import { HttpDashboardRepository } from "@/infrastructure/repositories/HttpDashboardRepository";
import { HttpDonaturRepository } from "@/infrastructure/repositories/HttpDonaturRepository";
import { HttpKategoriRepository } from "@/infrastructure/repositories/HttpKategoriRepository";
import { HttpKlaimRepository } from "@/infrastructure/repositories/HttpKlaimRepository";
import { HttpMitraRepository } from "@/infrastructure/repositories/HttpMitraRepository";
import { HttpOptionsRepository } from "@/infrastructure/repositories/HttpOptionsRepository";

// Client Composition Root (aman diimpor dari Client Components)
const httpClient = new FetchHttpClient(PUBLIC_API_URL);
const authRepository = new HttpAuthRepository(httpClient);
const batchRepository = new HttpBatchRepository(httpClient);
const dashboardRepository = new HttpDashboardRepository(httpClient);
const optionsRepository = new HttpOptionsRepository(httpClient);
const kategoriRepository = new HttpKategoriRepository(httpClient);
const donaturRepository = new HttpDonaturRepository(httpClient);
const mitraRepository = new HttpMitraRepository(httpClient);
const klaimRepository = new HttpKlaimRepository(httpClient);

function masterUseCases<T extends { id: number }>(repository: IMasterRepository<T>) {
  return {
    list: new ListMasterUseCase(repository),
    create: new CreateMasterUseCase(repository),
    update: new UpdateMasterUseCase(repository),
    delete: new DeleteMasterUseCase(repository),
  };
}

export const clientContainer = {
  useCases: {
    getCurrentUser: new GetCurrentUserUseCase(authRepository),
    login: new LoginUseCase(authRepository),
    logout: new LogoutUseCase(authRepository),
  },
  dashboard: new GetDashboardSummaryUseCase(dashboardRepository),
  master: {
    kategori: masterUseCases(kategoriRepository),
    donatur: masterUseCases(donaturRepository),
    mitra: masterUseCases(mitraRepository),
  },
  options: {
    klaim: new GetKlaimOptionsUseCase(optionsRepository),
    kriteria: new GetKriteriaKelayakanUseCase(optionsRepository),
    kategori: new GetMasterSelectOptionsUseCase(kategoriRepository),
    donatur: new GetMasterSelectOptionsUseCase(donaturRepository),
    mitra: new GetMasterSelectOptionsUseCase(mitraRepository),
  },
  batch: {
    list: new ListBatchUseCase(batchRepository),
    create: new CreateBatchUseCase(batchRepository),
    update: new UpdateBatchUseCase(batchRepository),
    delete: new DeleteBatchUseCase(batchRepository),
    options: new GetBatchOptionsUseCase(batchRepository),
    kriteria: new GetBatchKriteriaUseCase(batchRepository),
    upsertQc: new UpsertBatchQcUseCase(batchRepository),
  },
  klaim: {
    list: new ListKlaimUseCase(klaimRepository),
    create: new CreateKlaimUseCase(klaimRepository),
    detail: new GetKlaimDetailUseCase(klaimRepository),
    verify: new VerifyKlaimUseCase(klaimRepository),
    approve: new ApproveKlaimUseCase(klaimRepository),
    reject: new RejectKlaimUseCase(klaimRepository),
    pickup: new PickupKlaimUseCase(klaimRepository),
    cancel: new CancelKlaimUseCase(klaimRepository),
  },
};
