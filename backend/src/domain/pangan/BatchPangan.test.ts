import { describe, expect, it } from "bun:test";
import { assertBatchDates, requiresQcReview, type BatchInput } from "./BatchPangan";

const batch = {
  kodeBatch: "BATCH-01",
  namaPangan: "Roti",
  donaturId: 1,
  kategoriId: 1,
  stokAwal: 20,
  stokMinimum: 3,
  satuan: "Kotak",
  porsiPerSatuan: 2,
  waktuDiterima: new Date("2026-12-10T07:00:00Z"),
  batasKonsumsi: new Date("2026-12-11T07:00:00Z"),
};

describe("requiresQcReview", () => {
  const materialEdits: Array<[string, Partial<BatchInput>]> = [
    ["kode batch", { kodeBatch: "BATCH-02" }],
    ["nama pangan", { namaPangan: "Nasi" }],
    ["donatur", { donaturId: 2 }],
    ["kategori", { kategoriId: 2 }],
    ["satuan", { satuan: "Porsi" }],
    ["konversi porsiPerSatuan", { porsiPerSatuan: 3 }],
    ["waktu diterima", { waktuDiterima: new Date("2026-12-10T06:00:00Z") }],
    ["batas konsumsi", { batasKonsumsi: new Date("2026-12-10T17:00:00Z") }],
    ["penambahan stok", { stokAwal: 21 }],
  ];
  it.each(materialEdits)("memerlukan QC ulang saat %s berubah", (_name, edit) => {
    expect(requiresQcReview(batch, { ...batch, ...edit })).toBe(true);
  });

  it("mempertahankan QC untuk nilai sama, timestamp ekuivalen, dan pengurangan stok", () => {
    expect(requiresQcReview(batch, batch)).toBe(false);
    expect(requiresQcReview(batch, {
      ...batch,
      stokAwal: 19,
      stokMinimum: 5,
      waktuDiterima: new Date("2026-12-10T14:00:00+07:00"),
      batasKonsumsi: new Date("2026-12-11T14:00:00+07:00"),
    })).toBe(false);
  });
});

describe("assertBatchDates", () => {
  it("menolak batas konsumsi yang sama atau lebih awal dari waktu diterima", () => {
    const received = new Date("2026-12-10T07:00:00Z");
    expect(() => assertBatchDates(received, received)).toThrow();
    expect(() => assertBatchDates(new Date(received.getTime() - 1), received)).toThrow();
    expect(() => assertBatchDates(new Date(received.getTime() + 1), received)).not.toThrow();
  });
});
