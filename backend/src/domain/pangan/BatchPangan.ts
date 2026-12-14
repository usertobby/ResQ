import { AppError } from "../errors/AppError";
import type { Donatur, KategoriPangan, KriteriaKelayakan } from "../master/MasterData";

export const HASIL_QC = ["LULUS", "GAGAL"] as const;
export const SATUAN_PANGAN = ["Porsi", "Kotak", "Paket", "Botol"] as const;
export const QC_STATUS = [...HASIL_QC, "BELUM"] as const;
export const JUMLAH_KRITERIA_QC = 4;

export type HasilQc = (typeof HASIL_QC)[number];
export type QcStatus = (typeof QC_STATUS)[number];

export interface BatchInput {
  kodeBatch: string;
  namaPangan: string;
  donaturId: number;
  kategoriId: number;
  stokAwal: number;
  stokMinimum: number;
  satuan: string;
  porsiPerSatuan: number;
  waktuDiterima?: Date;
  batasKonsumsi: Date;
}

export interface QcInput {
  kriteriaId: number;
  hasil: HasilQc;
}

export interface QcSubmission {
  checks: QcInput[];
  suhuPenyimpanan: number;
  caraPenyimpanan: string;
  catatanQc: string;
}

export interface HasilCekKelayakanBatch extends QcInput {
  id: number;
  batchId: number;
  diperiksaOlehId: number;
  diperiksaPada: Date;
  kriteria: KriteriaKelayakan;
}

export interface BatchPangan extends BatchInput {
  id: number;
  waktuDiterima: Date;
  stokTersedia: number;
  qcRevision: number;
  suhuPenyimpanan: number | null;
  caraPenyimpanan: string | null;
  catatanQc: string | null;
  donatur: Donatur;
  kategori: KategoriPangan;
  hasilQc: HasilCekKelayakanBatch[];
}

export interface BatchFilters {
  search?: string;
  kategoriId?: number;
  donaturId?: number;
  layakOnly?: boolean;
  qcStatus?: QcStatus;
}

type BatchWithReceivedAt = BatchInput & { waktuDiterima: Date };

export function requiresQcReview(previous: BatchWithReceivedAt, next: BatchWithReceivedAt): boolean {
  return previous.kodeBatch !== next.kodeBatch ||
    previous.namaPangan !== next.namaPangan ||
    previous.donaturId !== next.donaturId ||
    previous.kategoriId !== next.kategoriId ||
    previous.satuan !== next.satuan ||
    previous.porsiPerSatuan !== next.porsiPerSatuan ||
    previous.waktuDiterima.getTime() !== next.waktuDiterima.getTime() ||
    previous.batasKonsumsi.getTime() !== next.batasKonsumsi.getTime() ||
    next.stokAwal > previous.stokAwal;
}

export function batchKelayakan(batch: BatchPangan, now: Date) {
  const remainingMs = batch.batasKonsumsi.getTime() - now.getTime();
  const qcStatus: QcStatus = batch.hasilQc.length !== JUMLAH_KRITERIA_QC
    ? "BELUM"
    : batch.hasilQc.some((item) => item.hasil === "GAGAL") ? "GAGAL" : "LULUS";

  return {
    qcStatus,
    isExpired: remainingMs <= 0,
    isRawanBasi: remainingMs > 0 && remainingMs <= 3 * 60 * 60 * 1000,
    isQcLolos: qcStatus === "LULUS",
    isLayakKlaim: batch.stokTersedia > 0 && remainingMs > 0 && qcStatus === "LULUS",
  };
}

export function assertBatchDates(batasKonsumsi: Date, waktuDiterima: Date): void {
  if (batasKonsumsi <= waktuDiterima) {
    const message = "Batas konsumsi harus setelah waktu diterima.";
    throw AppError.badRequest(message, "VALIDATION_ERROR", [{ field: "batasKonsumsi", message }]);
  }
}
