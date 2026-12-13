import type { LogDistribusiItem } from "../klaim/KlaimPangan";
import type { PrioritasKlaim, StatusKlaim } from "../klaim/KlaimStateMachine";
import type { BatchPangan } from "../pangan/BatchPangan";

export interface StatusCount {
  status: StatusKlaim;
  count: number;
}

export interface PrioritasCount {
  prioritas: PrioritasKlaim;
  count: number;
}

export interface StokKategoriSummary {
  kategoriId: number;
  kode: string;
  nama: string;
  totalStokLayak: number;
}

export interface PeringatanBatch {
  rawanBasi: BatchPangan[];
  stokKritis: BatchPangan[];
  belumQc: BatchPangan[];
  gagalQc: BatchPangan[];
  kedaluwarsa: BatchPangan[];
}

export interface DashboardSummary {
  totalKlaim: number;
  totalPorsiDiminta: number;
  totalPorsiTerselamatkan: number;
  byStatus: StatusCount[];
  byPrioritas: PrioritasCount[];
  stokPerKategori: StokKategoriSummary[];
  peringatanBatch: PeringatanBatch;
  recentLogs: LogDistribusiItem[];
  generatedAt: string;
}
