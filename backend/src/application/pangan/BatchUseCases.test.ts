import { describe, expect, it, mock } from "bun:test";
import { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type { BatchInput, BatchPangan, QcInput } from "../../domain/pangan/BatchPangan";
import type { IBatchPanganRepository } from "../../domain/pangan/ports/IBatchPanganRepository";
import {
  CreateBatchPanganUseCase,
  GetBatchPanganUseCase,
  ListBatchPanganUseCase,
} from "./BatchUseCases";

const admin = new AuthUser({
  id: 1, nama: "Admin", email: "admin@test", role: "ADMIN_FOODBANK",
  donaturId: null, mitraPenerimaId: null,
});
const donatur = new AuthUser({ ...admin.toProps(), id: 2, role: "DONATUR", donaturId: 7 });
const mitra = new AuthUser({ ...admin.toProps(), id: 3, role: "MITRA_PENERIMA", mitraPenerimaId: 3 });

const qc: QcInput[] = [1, 2, 3, 4].map((kriteriaId) => ({ kriteriaId, hasil: "LULUS" }));
const batch: BatchPangan = {
  id: 1,
  kodeBatch: "BATCH-01",
  namaPangan: "Roti",
  donaturId: 7,
  kategoriId: 1,
  stokAwal: 20,
  stokTersedia: 20,
  stokMinimum: 3,
  satuan: "Kotak",
  waktuDiterima: new Date("2026-01-01T00:00:00Z"),
  batasKonsumsi: new Date("2099-01-01T00:00:00Z"),
  kategori: { id: 1, kode: "B", nama: "Bakery", deskripsi: "Produk bakery" },
  donatur: { id: 7, kodeDonatur: "D", nama: "Bakery", jenisUsaha: "UKM", alamat: "-", kontak: "-" },
  hasilQc: qc.map(({ kriteriaId, hasil }) => ({
    id: kriteriaId,
    batchId: 1,
    kriteriaId,
    hasil,
    diperiksaOlehId: admin.id,
    diperiksaPada: new Date(),
    kriteria: { id: kriteriaId, kode: String(kriteriaId), nama: "QC", deskripsi: "Kriteria QC" },
  })),
};

function fakeRepository() {
  return {
    list: mock(async (_filters: Parameters<IBatchPanganRepository["list"]>[0]) => [
      batch,
      { ...batch, id: 2, stokTersedia: 0 },
      { ...batch, id: 3, hasilQc: [] },
      { ...batch, id: 4, batasKonsumsi: new Date(0) },
    ]),
    findById: mock(async () => batch),
    create: mock(async (input: BatchInput) => ({ ...batch, ...input })),
    update: mock(async () => batch),
    delete: mock(async () => {}),
  } satisfies IBatchPanganRepository;
}

describe("Batch pangan use cases", () => {
  it("memakai donaturId dari aktor dan mengabaikan nilai dari body", async () => {
    const repository = fakeRepository();
    const useCase = new CreateBatchPanganUseCase(repository);
    await useCase.execute({
      actor: donatur,
      body: {
        ...batch, donaturId: 999,
        waktuDiterima: batch.waktuDiterima.toISOString(),
        batasKonsumsi: batch.batasKonsumsi.toISOString(),
      },
    });
    expect(repository.create.mock.calls[0][0].donaturId).toBe(7);
  });

  it("membatasi hasil katalog mitra ke batch layak meski layakOnly=false", async () => {
    const useCase = new ListBatchPanganUseCase(fakeRepository());
    const result = await useCase.execute({ actor: mitra, query: { layakOnly: "false" } });
    expect(result.map(({ id }) => id)).toEqual([1]);
  });

  it("membatasi daftar donatur dan menolak detail milik donatur lain", async () => {
    const repository = fakeRepository();
    const other = new AuthUser({ ...donatur.toProps(), donaturId: 8 });
    const list = new ListBatchPanganUseCase(repository);
    expect(await list.execute({ actor: other, query: { donaturId: "7" } })).toEqual([]);
    expect(repository.list).not.toHaveBeenCalled();
    await list.execute({ actor: other, query: {} });
    expect(repository.list).toHaveBeenCalledWith(expect.objectContaining({ donaturId: 8 }));
    await expect(new GetBatchPanganUseCase(repository).execute({ actor: other, id: "1" }))
      .rejects.toEqual(AppError.forbidden());
  });
});
