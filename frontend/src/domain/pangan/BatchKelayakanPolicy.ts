import type { BatchPangan } from "./PanganTypes";

const RAWAN_BASI_HOURS = 3;

export class BatchKelayakanPolicy {
  static getRemainingHours(batasKonsumsiIso: string, now: Date = new Date()): number {
    return (new Date(batasKonsumsiIso).getTime() - now.getTime()) / (1000 * 60 * 60);
  }

  static isExpired(batasKonsumsiIso: string, now: Date = new Date()): boolean {
    return BatchKelayakanPolicy.getRemainingHours(batasKonsumsiIso, now) <= 0;
  }

  static isRawanBasi(batasKonsumsiIso: string, now: Date = new Date()): boolean {
    const hours = BatchKelayakanPolicy.getRemainingHours(batasKonsumsiIso, now);
    return hours > 0 && hours <= RAWAN_BASI_HOURS;
  }

  static getQcState(
    batch: Pick<BatchPangan, "hasilQc">,
    requiredCount = 4,
  ): "BELUM_QC" | "GAGAL" | "LULUS" {
    const checks = batch.hasilQc ?? [];
    if (checks.length < requiredCount) return "BELUM_QC";
    if (checks.some((item) => item.hasil === "GAGAL")) return "GAGAL";
    return "LULUS";
  }

  static isLayakKlaim(
    batch: Pick<BatchPangan, "stokTersedia" | "batasKonsumsi" | "hasilQc">,
    now: Date = new Date(),
  ): boolean {
    return (
      batch.stokTersedia > 0 &&
      !BatchKelayakanPolicy.isExpired(batch.batasKonsumsi, now) &&
      BatchKelayakanPolicy.getQcState(batch) === "LULUS"
    );
  }

  static formatSisaWaktu(batasKonsumsiIso: string, now: Date = new Date()): string {
    const hours = BatchKelayakanPolicy.getRemainingHours(batasKonsumsiIso, now);
    if (hours <= 0) return "Kedaluwarsa";
    if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} menit lagi`;
    if (hours < 24) return `${Math.floor(hours)} jam lagi`;
    return `${Math.floor(hours / 24)} hari lagi`;
  }
}
