import { CheckCircle2, ShieldAlert, UtensilsCrossed } from "lucide-react";
import { createServerContainer } from "@/composition/serverContainer";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { PrioritasBadge, StatusBadge } from "@/presentation/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { useCases } = createServerContainer();
  const health = await useCases.getSystemHealth.execute();

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <UtensilsCrossed className="h-3.5 w-3.5" />
              ResQ · Penyelamatan Surplus Pangan
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              Pondasi Monorepo ResQ Siap Dikembangkan
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Strict Clean Architecture (Domain, Application UseCases, Infrastructure Adapters,
              Composition Root, Presentation) dengan Next.js App Router, Tailwind CSS, dan Recharts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="DIAJUKAN" />
            <StatusBadge status="DIVERIFIKASI" />
            <StatusBadge status="DISETUJUI_DISIAPKAN" />
            <StatusBadge status="DIAMBIL_MITRA" />
            <PrioritasBadge prioritas="DARURAT" />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">Status Koneksi Backend API (SSR)</h2>
        <div className="mt-3">
          {health?.status === "ok" ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Terhubung ke <strong className="font-mono">{health.service}</strong> — Database:{" "}
                <strong className="font-mono">{health.database}</strong> ({health.timestamp})
              </span>
            </div>
          ) : (
            <AlertBanner
              variant="warning"
              code="BACKEND_UNREACHABLE"
              message="Backend API (http://localhost:4000/api/health) belum aktif atau database terputus. Jalankan `bun run dev:be` dari root monorepo ResQ."
            />
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            role: "DONATUR",
            desc: "Input & kelola batch surplus pangan sendiri; pantau hasil QC dan porsi terselamatkan.",
          },
          {
            role: "ADMIN_FOODBANK",
            desc: "Kelola master data, isi 4 kriteria QC pangan, verifikasi & setujui klaim atomik, pantau Dashboard.",
          },
          {
            role: "MITRA_PENERIMA",
            desc: "Ajukan klaim multi-batch (Reguler/Darurat), pantau status, konfirmasi pengambilan, atau batalkan.",
          },
        ].map((item) => (
          <div key={item.role} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-emerald-700">
              <ShieldAlert className="h-4 w-4" />
              {item.role}
            </div>
            <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
