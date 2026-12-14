import type { AuthUser } from "../auth/AuthTypes";
import type { BatchPangan, MitraPenerima } from "../pangan/PanganTypes";

export type PrioritasKlaim = "REGULER" | "DARURAT";

export type StatusKlaim =
  | "DIAJUKAN"
  | "DIVERIFIKASI"
  | "DISETUJUI_DISIAPKAN"
  | "DIAMBIL_MITRA"
  | "DITOLAK"
  | "DIBATALKAN";

export type StatusVerifikasiItem = "MENUNGGU" | "LAYAK" | "TIDAK_LAYAK";

export type AksiKlaim =
  | "MULAI_VERIFIKASI"
  | "SETUJUI_SIAPKAN"
  | "TOLAK"
  | "KONFIRMASI_DIAMBIL"
  | "BATALKAN";

export interface DetailKlaimPangan {
  id: number;
  klaimId: number;
  batchId: number;
  jumlahPorsi: number;
  statusVerifikasiItem: StatusVerifikasiItem;
  batch?: BatchPangan;
}

export interface LogDistribusiPangan {
  id: number;
  klaimId: number;
  aktorId: number;
  aksi: string;
  statusSebelum: StatusKlaim | null;
  statusSesudah: StatusKlaim;
  ringkasanPerubahan: string;
  createdAt: string;
  aktor?: Pick<AuthUser, "id" | "nama" | "role">;
}

export interface KlaimPangan {
  id: number;
  nomorKlaim: string;
  mitraPenerimaId: number;
  pemohonId: number;
  prioritas: PrioritasKlaim;
  status: StatusKlaim;
  catatanKebutuhan: string | null;
  alasanPenolakan: string | null;
  disetujuiPada: string | null;
  batasPengambilan?: string | null;
  diambilPada?: string | null;
  createdAt: string;
  mitraPenerima?: MitraPenerima;
  pemohon?: Pick<AuthUser, "id" | "nama" | "email" | "role">;
  details?: DetailKlaimPangan[];
  logs?: LogDistribusiPangan[];
  allowedActions?: AksiKlaim[];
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
  byStatus: Array<{ status: StatusKlaim; count: number }>;
  byPrioritas: Array<{ prioritas: PrioritasKlaim; count: number }>;
  stokPerKategori: Array<{ kategoriId: number; kode: string; nama: string; totalStokLayak: number }>;
  satuanBreakdown: SatuanBreakdownItem[];
  dampak: DampakMetrics;
  peringatanBatch: {
    rawanBasi: BatchPangan[];
    stokKritis: BatchPangan[];
    belumQc: BatchPangan[];
    gagalQc: BatchPangan[];
    kedaluwarsa: BatchPangan[];
  };
  recentLogs: LogDistribusiPangan[];
  generatedAt: string;
}

export interface DashboardFilters {
  search?: string;
  status?: StatusKlaim;
  prioritas?: PrioritasKlaim;
  mitraPenerimaId?: number;
  kategoriId?: number;
  donaturId?: number;
}
