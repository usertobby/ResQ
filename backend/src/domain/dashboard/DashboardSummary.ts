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

export interface SatuanBreakdownItem {
  satuan: string;
  dimintaUnit: number;
  disiapkanUnit: number;
  diambilUnit: number;
  stokLayakUnit: number;
}

export interface DampakMetrics {
  porsiKedaluwarsaStok: number;
  porsiGagalQc: number;
  klaimMenungguAmbil: number;
  klaimLewatTenggat: number;
  porsiLewatTenggat: number;
  klaimNoShow: number;
  rataRataJamTungguPersetujuan: number | null;
  rataRataJamTungguPengambilan: number | null;
  rasioPenyaluranPersen: number | null;
}

export interface DashboardSummary {
  totalKlaim: number;
  totalPorsiDiminta: number;
  totalPorsiDisiapkan: number;
  totalPorsiDiambil: number;
  byStatus: StatusCount[];
  byPrioritas: PrioritasCount[];
  stokPerKategori: StokKategoriSummary[];
  satuanBreakdown: SatuanBreakdownItem[];
  dampak: DampakMetrics;
  peringatanBatch: PeringatanBatch;
  recentLogs: LogDistribusiItem[];
  generatedAt: string;
}
