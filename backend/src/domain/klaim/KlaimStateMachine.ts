import type { Role } from "../auth/Role";

export const STATUS_KLAIM = [
  "DIAJUKAN",
  "DIVERIFIKASI",
  "DISETUJUI_DISIAPKAN",
  "DIAMBIL_MITRA",
  "DITOLAK",
  "DIBATALKAN",
] as const;

export type StatusKlaim = (typeof STATUS_KLAIM)[number];

export const PRIORITAS_KLAIM = ["REGULER", "DARURAT"] as const;
export type PrioritasKlaim = (typeof PRIORITAS_KLAIM)[number];

export const TERMINAL_STATUSES: ReadonlySet<StatusKlaim> = new Set([
  "DIAMBIL_MITRA",
  "DITOLAK",
  "DIBATALKAN",
]);

export const DEFAULT_PICKUP_WINDOW_MS = 4 * 60 * 60 * 1000;

export type AksiKlaim =
  | "MULAI_VERIFIKASI"
  | "SETUJUI_SIAPKAN"
  | "TOLAK"
  | "KONFIRMASI_DIAMBIL"
  | "BATALKAN";

export interface TransitionRule {
  aksi: AksiKlaim;
  from: StatusKlaim[];
  to: StatusKlaim;
  allowedRoles: Role[];
  requiresReason: boolean;
  isAtomicStockChange: boolean;
}

// Sinkron 100% dengan docs/state-machine.svg (use.svg)
export const KLAIM_TRANSITION_RULES: Record<AksiKlaim, TransitionRule> = {
  MULAI_VERIFIKASI: {
    aksi: "MULAI_VERIFIKASI",
    from: ["DIAJUKAN"],
    to: "DIVERIFIKASI",
    allowedRoles: ["ADMIN_FOODBANK"],
    requiresReason: false,
    isAtomicStockChange: false,
  },
  SETUJUI_SIAPKAN: {
    aksi: "SETUJUI_SIAPKAN",
    from: ["DIVERIFIKASI"],
    to: "DISETUJUI_DISIAPKAN",
    allowedRoles: ["ADMIN_FOODBANK"],
    requiresReason: false,
    isAtomicStockChange: true, // Transaksi Atomik #1: potong stok + QC + expiry + kuota + log
  },
  TOLAK: {
    aksi: "TOLAK",
    from: ["DIAJUKAN", "DIVERIFIKASI"],
    to: "DITOLAK",
    allowedRoles: ["ADMIN_FOODBANK"],
    requiresReason: true,
    isAtomicStockChange: false,
  },
  KONFIRMASI_DIAMBIL: {
    aksi: "KONFIRMASI_DIAMBIL",
    from: ["DISETUJUI_DISIAPKAN"],
    to: "DIAMBIL_MITRA",
    allowedRoles: ["ADMIN_FOODBANK", "MITRA_PENERIMA"],
    requiresReason: false,
    isAtomicStockChange: false,
  },
  BATALKAN: {
    aksi: "BATALKAN",
    from: ["DIAJUKAN", "DIVERIFIKASI", "DISETUJUI_DISIAPKAN"],
    to: "DIBATALKAN",
    allowedRoles: ["ADMIN_FOODBANK", "MITRA_PENERIMA"],
    requiresReason: true,
    isAtomicStockChange: true, // Transaksi Atomik #2: restock cerdas bila dari DISETUJUI_DISIAPKAN
  },
};
