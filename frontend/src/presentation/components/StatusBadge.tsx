import type { PrioritasKlaim, StatusKlaim } from "@/domain/klaim/KlaimTypes";

const STATUS_STYLE: Record<StatusKlaim, { label: string; className: string }> = {
  DIAJUKAN: { label: "Diajukan", className: "bg-slate-100 text-slate-700 border-slate-200" },
  DIVERIFIKASI: { label: "Diverifikasi", className: "bg-sky-100 text-sky-700 border-sky-200" },
  DISETUJUI_DISIAPKAN: {
    label: "Disetujui & Disiapkan",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  DIAMBIL_MITRA: {
    label: "Diambil Mitra",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  DITOLAK: { label: "Ditolak", className: "bg-rose-100 text-rose-700 border-rose-200" },
  DIBATALKAN: { label: "Dibatalkan", className: "bg-zinc-200 text-zinc-700 border-zinc-300" },
};

const PRIORITAS_STYLE: Record<PrioritasKlaim, { label: string; className: string }> = {
  REGULER: { label: "Reguler", className: "bg-slate-100 text-slate-700 border-slate-200" },
  DARURAT: { label: "Darurat", className: "bg-rose-600 text-white border-rose-700" },
};

export function StatusBadge({ status }: { status: StatusKlaim }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export function PrioritasBadge({ prioritas }: { prioritas: PrioritasKlaim }) {
  const style = PRIORITAS_STYLE[prioritas];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${style.className}`}
    >
      {style.label}
    </span>
  );
}
