import { GetCurrentUserUseCase } from "@/application/auth/GetCurrentUserUseCase";
import { LoginUseCase } from "@/application/auth/LoginUseCase";
import { LogoutUseCase } from "@/application/auth/LogoutUseCase";
import { PUBLIC_API_URL } from "@/infrastructure/config/env";
import { FetchHttpClient } from "@/infrastructure/http/FetchHttpClient";
import { HttpAuthRepository } from "@/infrastructure/repositories/HttpAuthRepository";
import { ListMasterUseCase, CreateMasterUseCase, UpdateMasterUseCase, DeleteMasterUseCase } from "@/application/master/MasterUseCases";
import type { Donatur, KategoriPangan, MitraPenerima } from "@/domain/pangan/PanganTypes";
import { HttpMasterRepository } from "@/infrastructure/repositories/HttpMasterRepository";
import { CreateBatchUseCase, DeleteBatchUseCase, GetBatchKriteriaUseCase, GetBatchOptionsUseCase, ListBatchUseCase, UpdateBatchUseCase, UpsertBatchQcUseCase } from "@/application/pangan/BatchUseCases";
import { HttpBatchRepository } from "@/infrastructure/repositories/HttpBatchRepository";

// Client Composition Root (aman diimpor dari Client Components)
const httpClient = new FetchHttpClient(PUBLIC_API_URL);
const authRepository = new HttpAuthRepository(httpClient);
const batchRepository = new HttpBatchRepository(httpClient);

function masterUseCases<T extends { id: number }>(endpoint: string) {
  const repository = new HttpMasterRepository<T>(httpClient, endpoint);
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
  master: {
    kategori: masterUseCases<KategoriPangan>("/kategori-pangan"),
    donatur: masterUseCases<Donatur>("/donatur"),
    mitra: masterUseCases<MitraPenerima>("/mitra-penerima"),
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
};
