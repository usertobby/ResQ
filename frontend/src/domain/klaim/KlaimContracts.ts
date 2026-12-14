import type { PaginatedResponse } from "../common/CommonTypes";
import type { BatchPangan } from "../pangan/PanganTypes";
import type { DashboardFilters, DetailKlaimPangan, KlaimPangan, PrioritasKlaim } from "./KlaimTypes";

export type KlaimSortBy = "createdAt" | "nomorKlaim" | "status" | "prioritas";
export type SortOrder = "asc" | "desc";

export interface KlaimListQuery extends DashboardFilters {
  sortBy?: KlaimSortBy;
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
}

export interface KlaimListItem extends KlaimPangan {
  totalPorsi: number;
  totalUnit?: number;
}

export type KlaimListResult = PaginatedResponse<KlaimListItem>;

export interface KlaimKuotaInfo {
  kuotaHarianPorsi: number;
  terpakaiHariIni: number;
  sisaKuotaHariIni: number;
  totalPorsiKlaimIni: number;
  melebihiKuota: boolean;
}

export interface KlaimDetailItem extends DetailKlaimPangan {
  isStokCukup: boolean;
  setaraPorsi?: number;
  batch: BatchPangan;
}

export interface KlaimDetail extends Omit<KlaimPangan, "details"> {
  totalPorsi: number;
  totalUnit?: number;
  kuotaHarian: KlaimKuotaInfo;
  details: KlaimDetailItem[];
}

export interface ReleaseOverdueResult {
  releasedCount: number;
  restockedPorsi: number;
  skippedBatches: string[];
  releasedClaimNumbers: string[];
}

export interface CreateKlaimItemInput {
  batchId: number;
  jumlahPorsi: number;
}

export interface CreateKlaimInput {
  prioritas: PrioritasKlaim;
  mitraPenerimaId?: number;
  catatanKebutuhan?: string | null;
  items: CreateKlaimItemInput[];
}

export const MIN_ALASAN_LENGTH = 5;
