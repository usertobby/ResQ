import { describe, expect, it, mock } from "bun:test";
import type { IMasterRepository } from "@/domain/master/ports/IMasterRepository";
import type { IOptionsRepository } from "@/domain/options/ports/IOptionsRepository";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import {
  GetKlaimOptionsUseCase,
  GetMasterSelectOptionsUseCase,
  GetKriteriaKelayakanUseCase,
} from "./OptionsUseCases";

const klaimOptions: KlaimOptions = {
  status: [{ value: "DIAJUKAN", label: "Diajukan" }],
  prioritas: [{ value: "REGULER", label: "Reguler" }],
  hasilQc: [{ value: "LULUS", label: "Lulus" }],
  qcFilterOptions: [{ value: "BELUM", label: "Belum diperiksa" }],
  satuan: [{ value: "Porsi", label: "Porsi" }],
  sortOptions: [{ value: "createdAt", label: "Tanggal pengajuan" }],
};

const optionsRepository: IOptionsRepository = {
  getKlaimOptions: mock(async () => klaimOptions),
  getKriteriaKelayakan: mock(async () => [
    { id: 1, kode: "KEMASAN_UTUH", nama: "Kemasan Utuh", deskripsi: "Aman" },
  ]),
};

describe("GetKlaimOptionsUseCase", () => {
  it("mengambil seluruh opsi dropdown dari repository API", async () => {
    const result = await new GetKlaimOptionsUseCase(optionsRepository).execute();

    expect(result).toEqual(klaimOptions);
    expect(optionsRepository.getKlaimOptions).toHaveBeenCalledTimes(1);
  });
});

describe("GetKriteriaKelayakanUseCase", () => {
  it("mengembalikan kriteria QC dari repository API", async () => {
    const result = await new GetKriteriaKelayakanUseCase(optionsRepository).execute();

    expect(result).toHaveLength(1);
    expect(result[0].kode).toBe("KEMASAN_UTUH");
  });
});

describe("GetMasterSelectOptionsUseCase", () => {
  it("memetakan master data API menjadi opsi value-label berbasis id dan nama", async () => {
    const repository: IMasterRepository<{ id: number; nama: string }> = {
      list: mock(async () => [
        { id: 3, nama: "Panti Asuhan Kasih Bunda" },
        { id: 7, nama: "Rumah Singgah Harapan" },
      ]),
      create: mock(async (input) => ({ id: 9, ...input })),
      update: mock(async (id, input) => ({ id, ...input })),
      delete: mock(async () => undefined),
    };

    const result = await new GetMasterSelectOptionsUseCase(repository).execute();

    expect(result).toEqual([
      { value: "3", label: "Panti Asuhan Kasih Bunda" },
      { value: "7", label: "Rumah Singgah Harapan" },
    ]);
  });
});
