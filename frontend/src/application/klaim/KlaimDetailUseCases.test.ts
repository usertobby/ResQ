import { describe, expect, it, mock } from "bun:test";
import { DomainError } from "@/domain/errors/DomainError";
import type { KlaimDetail } from "@/domain/klaim/KlaimContracts";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";
import {
  ApproveKlaimUseCase,
  CancelKlaimUseCase,
  GetKlaimDetailUseCase,
  PickupKlaimUseCase,
  RejectKlaimUseCase,
  ReleaseOverdueKlaimUseCase,
  VerifyKlaimUseCase,
} from "./KlaimDetailUseCases";

const detail = { id: 7, status: "DIVERIFIKASI" } as KlaimDetail;

function fakeRepository() {
  return {
    getById: mock(async () => detail),
    verify: mock(async () => detail),
    approve: mock(async () => detail),
    pickup: mock(async () => detail),
    reject: mock(async () => detail),
    cancel: mock(async () => detail),
    releaseOverdue: mock(async () => ({
      releasedCount: 1,
      restockedPorsi: 6,
      skippedBatches: [],
      releasedClaimNumbers: ["KLM-2026-0021"],
    })),
  };
}

describe("Klaim detail & transition use cases", () => {
  it("meneruskan id ke endpoint detail dan transisi tanpa alasan", async () => {
    const repo = fakeRepository();
    const repository = repo as unknown as IKlaimRepository;
    await new GetKlaimDetailUseCase(repository).execute(7);
    await new VerifyKlaimUseCase(repository).execute(7);
    await new ApproveKlaimUseCase(repository).execute(7);
    await new PickupKlaimUseCase(repository).execute(7);
    const released = await new ReleaseOverdueKlaimUseCase(repository).execute();
    expect(repo.getById).toHaveBeenCalledWith(7);
    expect(repo.verify).toHaveBeenCalledWith(7);
    expect(repo.approve).toHaveBeenCalledWith(7);
    expect(repo.pickup).toHaveBeenCalledWith(7);
    expect(repo.releaseOverdue).toHaveBeenCalled();
    expect(released.releasedCount).toBe(1);
  });

  it("memangkas alasan sebelum menolak atau membatalkan", async () => {
    const repo = fakeRepository();
    const repository = repo as unknown as IKlaimRepository;
    await new RejectKlaimUseCase(repository).execute({ id: 7, alasan: "  Batch kedaluwarsa  " });
    await new CancelKlaimUseCase(repository).execute({ id: 7, alasan: "Mitra batal ambil" });
    expect(repo.reject).toHaveBeenCalledWith(7, "Batch kedaluwarsa");
    expect(repo.cancel).toHaveBeenCalledWith(7, "Mitra batal ambil");
  });

  it("menolak alasan kurang dari 5 karakter tanpa memanggil API", async () => {
    const repo = fakeRepository();
    const repository = repo as unknown as IKlaimRepository;
    const rejection = new RejectKlaimUseCase(repository).execute({ id: 7, alasan: " ok " });
    await expect(rejection).rejects.toBeInstanceOf(DomainError);
    await expect(new CancelKlaimUseCase(repository).execute({ id: 7, alasan: "" })).rejects.toThrow("Alasan wajib diisi.");
    expect(repo.reject).not.toHaveBeenCalled();
    expect(repo.cancel).not.toHaveBeenCalled();
  });
});
