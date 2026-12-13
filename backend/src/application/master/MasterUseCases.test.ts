import { describe, expect, it, mock } from "bun:test";
import { ZodError } from "zod";
import { AppError } from "../../domain/errors/AppError";
import type { MitraPenerima } from "../../domain/master/MasterData";
import type { IMitraPenerimaRepository } from "../../domain/master/ports/IMasterRepository";
import { CreateMasterUseCase, GetMasterUseCase, UpdateMasterUseCase, mitraInput } from "./MasterUseCases";

const mitra = {
  id: 1,
  kodeMitra: "MITRA-01",
  nama: "Panti Kasih",
  kota: "Surabaya",
  jumlahPenerimaManfaat: 12,
  kuotaHarianPorsi: 20,
};

function fakeRepository() {
  return {
    list: mock(async () => [mitra]),
    findById: mock(async () => null),
    create: mock(async (data: Omit<MitraPenerima, "id">) => ({ id: 1, ...data })),
    update: mock(async (id: number, data: Omit<MitraPenerima, "id">) => ({ id, ...data })),
    delete: mock(async () => {}),
  } satisfies IMitraPenerimaRepository;
}

describe("Master use cases", () => {
  it("memangkas input dan hanya menyimpan field yang diterima", async () => {
    const repository = fakeRepository();
    const useCase = new CreateMasterUseCase<MitraPenerima>(repository, mitraInput);
    expect(await useCase.execute({ ...mitra, id: 99, nama: " Panti Kasih " })).toEqual(mitra);
    expect(repository.create.mock.calls[0][0]).not.toHaveProperty("id");
  });

  it("menolak kuota atau jumlah penerima yang tidak valid sebelum menyentuh repository", async () => {
    const repository = fakeRepository();
    const useCase = new UpdateMasterUseCase<MitraPenerima>(repository, mitraInput);
    await expect(useCase.execute({ id: "1", body: { ...mitra, kuotaHarianPorsi: 0 } }))
      .rejects.toBeInstanceOf(ZodError);
    await expect(useCase.execute({ id: "1", body: { ...mitra, jumlahPenerimaManfaat: 1.5 } }))
      .rejects.toBeInstanceOf(ZodError);
    expect(repository.update).not.toHaveBeenCalled();
    expect((await useCase.execute({ id: "1", body: { ...mitra, kuotaHarianPorsi: 40 } })).kuotaHarianPorsi)
      .toBe(40);
  });

  it("menolak ID yang tidak valid dan melaporkan ID yang tidak ditemukan", async () => {
    const repository = fakeRepository();
    const useCase = new GetMasterUseCase<MitraPenerima>(repository);
    await expect(useCase.execute("1e3")).rejects.toBeInstanceOf(ZodError);
    expect(repository.findById).not.toHaveBeenCalled();
    await expect(useCase.execute("1")).rejects.toEqual(AppError.notFound());
  });
});
