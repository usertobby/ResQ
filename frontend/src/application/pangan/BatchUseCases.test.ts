import { describe, expect, it, mock } from "bun:test";
import type { BatchFilters, BatchInput, BatchPangan, QcInput, QcSubmission } from "@/domain/pangan/PanganTypes";
import type { IBatchRepository } from "@/domain/pangan/ports/IBatchRepository";
import {
  CreateBatchUseCase,
  DeleteBatchUseCase,
  ListBatchUseCase,
  UpdateBatchUseCase,
  UpsertBatchQcUseCase,
} from "./BatchUseCases";

const sampleBatch: BatchPangan = {
  id: 10,
  kodeBatch: "BATCH-TEST-01",
  namaPangan: "Roti Tawar",
  donaturId: 1,
  kategoriId: 2,
  stokAwal: 20,
  stokTersedia: 20,
  stokMinimum: 5,
  satuan: "Pack",
  porsiPerSatuan: 2,
  waktuDiterima: "2026-12-14T01:00:00.000Z",
  batasKonsumsi: "2026-12-14T10:00:00.000Z",
  qcRevision: 0,
};

const sampleInput: BatchInput = {
  kodeBatch: "BATCH-TEST-01",
  namaPangan: "Roti Tawar",
  donaturId: 1,
  kategoriId: 2,
  stokAwal: 20,
  stokMinimum: 5,
  satuan: "Pack",
  porsiPerSatuan: 2,
  batasKonsumsi: "2026-12-14T10:00:00.000Z",
};

function fakeBatchRepository(): IBatchRepository {
  return {
    list: mock(async (_filters: BatchFilters) => [sampleBatch]),
    create: mock(async (_input: BatchInput) => sampleBatch),
    update: mock(async (_id: number, _input: BatchInput) => ({ ...sampleBatch, qcRevision: 1 })),
    delete: mock(async (_id: number) => undefined),
    upsertQc: mock(async (_id: number, _qc: QcSubmission, qcRevision: number) => ({
      ...sampleBatch,
      qcRevision,
    })),
  };
}

describe("BatchUseCases", () => {
  it("meneruskan filter list, CRUD batch, dan upsert QC melalui IBatchRepository", async () => {
    const repo = fakeBatchRepository();
    const filters: BatchFilters = { search: "roti", qcStatus: "BELUM" };
    const checks: QcInput[] = [{ kriteriaId: 1, hasil: "LULUS" }];
    const qc: QcSubmission = {
      checks,
      suhuPenyimpanan: 4.2,
      caraPenyimpanan: "Chiller 2–4°C",
      catatanQc: "Kondisi fisik layak",
    };

    expect(await new ListBatchUseCase(repo).execute(filters)).toEqual([sampleBatch]);
    expect(repo.list).toHaveBeenCalledWith(filters);

    expect(await new CreateBatchUseCase(repo).execute(sampleInput)).toEqual(sampleBatch);
    expect(repo.create).toHaveBeenCalledWith(sampleInput);

    expect((await new UpdateBatchUseCase(repo).execute({ id: 10, input: sampleInput })).qcRevision).toBe(1);
    expect(repo.update).toHaveBeenCalledWith(10, sampleInput);

    await new DeleteBatchUseCase(repo).execute(10);
    expect(repo.delete).toHaveBeenCalledWith(10);

    expect(
      (await new UpsertBatchQcUseCase(repo).execute({ id: 10, qc, qcRevision: 2 })).qcRevision,
    ).toBe(2);
    expect(repo.upsertQc).toHaveBeenCalledWith(10, qc, 2);
  });
});
