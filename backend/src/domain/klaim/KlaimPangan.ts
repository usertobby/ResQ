import type { Role } from "../auth/Role";
import type { MitraPenerima } from "../master/MasterData";
import type { BatchPangan } from "../pangan/BatchPangan";
import type { AksiKlaim, PrioritasKlaim, StatusKlaim } from "./KlaimStateMachine";

export const STATUS_VERIFIKASI_ITEM = ["MENUNGGU", "LAYAK", "TIDAK_LAYAK"] as const;
export type StatusVerifikasiItem = (typeof STATUS_VERIFIKASI_ITEM)[number];

export const KLAIM_SORT_FIELDS = ["createdAt", "nomorKlaim", "status", "prioritas"] as const;
export type KlaimSortBy = (typeof KLAIM_SORT_FIELDS)[number];

export const SORT_ORDERS = ["asc", "desc"] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export interface KlaimItemInput {
  batchId: number;
  jumlahPorsi: number;
}

export interface CreateKlaimData {
  mitraPenerimaId: number;
  pemohonId: number;
  prioritas: PrioritasKlaim;
  catatanKebutuhan: string | null;
  items: KlaimItemInput[];
}

export interface KlaimFilters {
  search?: string;
  status?: StatusKlaim;
  prioritas?: PrioritasKlaim;
  mitraPenerimaId?: number;
  kategoriId?: number;
  donaturId?: number;
}

export interface KlaimListQuery extends KlaimFilters {
  sortBy: KlaimSortBy;
  sortOrder: SortOrder;
  page: number;
  limit: number;
}

export interface KlaimActorSummary {
  id: number;
  nama: string;
  role: Role;
}

export interface KlaimPemohonSummary extends KlaimActorSummary {
  email: string;
}

export interface DetailKlaimItem {
  id: number;
  klaimId: number;
  batchId: number;
  jumlahPorsi: number;
  statusVerifikasiItem: StatusVerifikasiItem;
  batch: BatchPangan;
}

export interface LogDistribusiItem {
  id: number;
  klaimId: number;
  aktorId: number;
  aksi: string;
  statusSebelum: StatusKlaim | null;
  statusSesudah: StatusKlaim;
  ringkasanPerubahan: string;
  createdAt: Date;
  aktor: KlaimActorSummary;
}

export interface KlaimRecord {
  id: number;
  nomorKlaim: string;
  mitraPenerimaId: number;
  pemohonId: number;
  prioritas: PrioritasKlaim;
  status: StatusKlaim;
  catatanKebutuhan: string | null;
  alasanPenolakan: string | null;
  disetujuiPada: Date | null;
  batasPengambilan: Date | null;
  diambilPada: Date | null;
  createdAt: Date;
  updatedAt: Date;
  mitraPenerima: MitraPenerima;
  pemohon: KlaimPemohonSummary;
  details: DetailKlaimItem[];
}

export interface KlaimDetailRecord extends KlaimRecord {
  logs: LogDistribusiItem[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface KlaimKuotaInfo {
  kuotaHarianPorsi: number;
  terpakaiHariIni: number;
  sisaKuotaHariIni: number;
  totalPorsiKlaimIni: number;
  melebihiKuota: boolean;
}

export interface KlaimTransitionCommand {
  id: number;
  actorId: number;
  aksi: AksiKlaim;
  fromStatus: StatusKlaim;
  alasan?: string;
}

export interface ReleaseOverdueResult {
  releasedCount: number;
  restockedPorsi: number;
  skippedBatches: string[];
  releasedClaimNumbers: string[];
}

export function detailSetaraPorsi(detail: {
  jumlahPorsi: number;
  batch: { porsiPerSatuan?: number | null };
}): number {
  return detail.jumlahPorsi * (detail.batch.porsiPerSatuan ?? 1);
}
