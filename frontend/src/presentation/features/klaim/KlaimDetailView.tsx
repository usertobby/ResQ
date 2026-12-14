"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, PackageCheck, RefreshCw, XCircle, Ban, History } from "lucide-react";
import { clientContainer } from "@/composition/clientContainer";
import { DomainError } from "@/domain/errors/DomainError";
import type { KlaimDetail, KlaimDetailItem } from "@/domain/klaim/KlaimContracts";
import type { AksiKlaim, StatusVerifikasiItem } from "@/domain/klaim/KlaimTypes";
import { BatchKelayakanPolicy } from "@/domain/pangan/BatchKelayakanPolicy";
import { PrioritasBadge, StatusBadge } from "@/presentation/components/StatusBadge";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { EmptyState } from "@/presentation/components/feedback/EmptyState";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { useAuth } from "@/presentation/providers/AuthProvider";
import { ReasonModal } from "./ReasonModal";

const ITEM_STATUS: Record<StatusVerifikasiItem, { label: string; className: string }> = {
  MENUNGGU: { label: "Menunggu", className: "bg-slate-100 text-slate-700" },
  LAYAK: { label: "Layak", className: "bg-emerald-100 text-emerald-800" },
  TIDAK_LAYAK: { label: "Tidak layak", className: "bg-rose-100 text-rose-700" },
};

const HIGHLIGHT_TAGS = /(\[[^\]]+\])/g;
const IS_TAG = /^\[[^\]]+\]$/;

interface ActionConfig {
  label: string;
  icon: ReactNode;
  className: string;
  needsReason: boolean;
}

function actionConfig(aksi: AksiKlaim, klaim: KlaimDetail): ActionConfig {
  const primary = "bg-[#107333] text-white hover:bg-[#0e5b2b]";
  const danger = "border border-rose-300 bg-white text-rose-700 hover:bg-rose-50";
  switch (aksi) {
    case "MULAI_VERIFIKASI":
      return { label: "Mulai Verifikasi", icon: <ClipboardCheck className="h-4 w-4" />, className: primary, needsReason: false };
    case "SETUJUI_SIAPKAN":
      return { label: "Setujui & Siapkan", icon: <CheckCircle2 className="h-4 w-4" />, className: primary, needsReason: false };
    case "KONFIRMASI_DIAMBIL":
      return { label: "Konfirmasi Diambil", icon: <PackageCheck className="h-4 w-4" />, className: primary, needsReason: false };
    case "TOLAK":
      return {
        label: klaim.status === "DIVERIFIKASI" ? "Tolak Tidak Layak" : "Tolak",
        icon: <XCircle className="h-4 w-4" />,
        className: danger,
        needsReason: true,
      };
    case "BATALKAN":
      return {
        label: klaim.status === "DISETUJUI_DISIAPKAN" ? "Batalkan & Restock" : "Batalkan",
        icon: <Ban className="h-4 w-4" />,
        className: danger,
        needsReason: true,
      };
  }
}

function formatWaktu(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function Pill({ tone, children }: { tone: "ok" | "bad" | "warn" | "muted"; children: ReactNode }) {
  const tones = {
    ok: "bg-emerald-100 text-emerald-800",
    bad: "bg-rose-100 text-rose-700",
    warn: "bg-amber-100 text-amber-800",
    muted: "bg-slate-100 text-slate-700",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

function KelayakanBadges({ item }: { item: KlaimDetailItem }) {
  const batch = item.batch;
  const expired = batch.isExpired ?? BatchKelayakanPolicy.isExpired(batch.batasKonsumsi);
  const rawan = batch.isRawanBasi ?? BatchKelayakanPolicy.isRawanBasi(batch.batasKonsumsi);
  const qc = batch.qcStatus ?? (BatchKelayakanPolicy.getQcState(batch) === "BELUM_QC" ? "BELUM" : BatchKelayakanPolicy.getQcState(batch));
  return (
    <div className="flex flex-wrap gap-1">
      {expired ? <Pill tone="bad">Kedaluwarsa</Pill> : rawan ? <Pill tone="warn">Rawan basi · {BatchKelayakanPolicy.formatSisaWaktu(batch.batasKonsumsi)}</Pill> : <Pill tone="ok">Segar · {BatchKelayakanPolicy.formatSisaWaktu(batch.batasKonsumsi)}</Pill>}
      {qc === "LULUS" ? <Pill tone="ok">QC lulus</Pill> : qc === "GAGAL" ? <Pill tone="bad">QC gagal</Pill> : <Pill tone="warn">Belum QC</Pill>}
      {item.isStokCukup ? <Pill tone="ok">Stok cukup</Pill> : <Pill tone="bad">Stok kurang</Pill>}
    </div>
  );
}

function RingkasanLog({ text }: { text: string }) {
  return (
    <>
      {text.split(HIGHLIGHT_TAGS).map((part, index) =>
        IS_TAG.test(part) ? (
          <mark key={index} className="rounded bg-amber-100 px-1 font-semibold text-amber-900">{part}</mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export function KlaimDetailView({ id }: { id: number }) {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [klaim, setKlaim] = useState<KlaimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [actionError, setActionError] = useState<Error | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState<AksiKlaim | null>(null);
  const [reasonFor, setReasonFor] = useState<AksiKlaim | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, router, user]);

  const load = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) setLoading(true);
    try {
      setKlaim(await clientContainer.klaim.detail.execute(id));
      setLoadError(null);
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason : new Error("Detail klaim gagal dimuat."));
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (authLoading || !user) return;
    void load(true);
  }, [authLoading, load, user]);

  const run = async (aksi: AksiKlaim, alasan?: string) => {
    if (!klaim) return;
    const label = actionConfig(aksi, klaim).label;
    setPending(aksi);
    setActionError(null);
    setSuccess(null);
    try {
      const { klaim: uc } = clientContainer;
      const updated =
        aksi === "MULAI_VERIFIKASI" ? await uc.verify.execute(id)
        : aksi === "SETUJUI_SIAPKAN" ? await uc.approve.execute(id)
        : aksi === "KONFIRMASI_DIAMBIL" ? await uc.pickup.execute(id)
        : aksi === "TOLAK" ? await uc.reject.execute({ id, alasan: alasan ?? "" })
        : await uc.cancel.execute({ id, alasan: alasan ?? "" });
      setKlaim(updated);
      setReasonFor(null);
      setSuccess(`Aksi "${label}" berhasil. Status klaim kini diperbarui.`);
    } catch (reason) {
      setReasonFor(null);
      setActionError(reason instanceof Error ? reason : new Error(`Aksi "${label}" gagal.`));
      await load(false);
    } finally {
      setPending(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (authLoading || !user) {
    return <LoadingState label={authLoading ? "Memeriksa sesi..." : "Mengalihkan ke halaman masuk..."} />;
  }

  if (loading && !klaim) return <LoadingState label="Memuat detail klaim..." />;

  if (!klaim) {
    return (
      <section className="space-y-4">
        {loadError ? (
          <AlertBanner
            message={loadError.message}
            code={loadError instanceof DomainError ? loadError.code : undefined}
            details={loadError instanceof DomainError ? loadError.details : undefined}
          />
        ) : null}
        <EmptyState
          title="Klaim tidak dapat ditampilkan"
          description="Klaim mungkin tidak ada atau Anda tidak memiliki akses ke klaim ini."
          action={<Link href="/klaim" className="rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0e5b2b]">Kembali ke daftar</Link>}
        />
      </section>
    );
  }

  const actions = klaim.allowedActions ?? [];
  const kuota = klaim.kuotaHarian;
  const kuotaPersen = kuota.kuotaHarianPorsi > 0 ? Math.min(100, (kuota.terpakaiHariIni / kuota.kuotaHarianPorsi) * 100) : 0;
  const logs = [...(klaim.logs ?? [])].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const reasonConfig = reasonFor ? actionConfig(reasonFor, klaim) : null;

  return (
    <section className="space-y-6">
      <Link href="/klaim" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#107333] hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Daftar klaim
      </Link>

      {actionError ? (
        <AlertBanner
          message={actionError.message}
          code={actionError instanceof DomainError ? `${actionError.code ?? "ERROR"} (HTTP ${actionError.status})` : undefined}
          details={actionError instanceof DomainError ? actionError.details : undefined}
        />
      ) : null}
      {success ? <AlertBanner variant="info" message={success} /> : null}
      {loadError ? <AlertBanner variant="warning" message={loadError.message} /> : null}

      {klaim.status === "DISETUJUI_DISIAPKAN" && klaim.batasPengambilan ? (
        <AlertBanner
          variant={new Date(klaim.batasPengambilan).getTime() <= Date.now() ? "error" : "warning"}
          message={
            new Date(klaim.batasPengambilan).getTime() <= Date.now()
              ? `Tenggat pengambilan terlewati (${formatWaktu(klaim.batasPengambilan)}). Klaim berstatus no-show; batalkan atau lepaskan stok agar tidak kedaluwarsa tertahan.`
              : `Tenggat pengambilan: ${formatWaktu(klaim.batasPengambilan)} (${BatchKelayakanPolicy.formatSisaWaktu(klaim.batasPengambilan)}). Pengambilan ulang memvalidasi batas konsumsi dan QC.`
          }
        />
      ) : null}

      <header className="rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold text-[#107333]">{klaim.nomorKlaim}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#173b2a]">{klaim.mitraPenerima?.nama ?? "Klaim pangan"}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={klaim.status} />
              <PrioritasBadge prioritas={klaim.prioritas} />
              <span className="text-xs text-[#53675a]">
                Diajukan {formatWaktu(klaim.createdAt)} oleh {klaim.pemohon?.nama ?? "—"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void load(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-sm font-semibold text-[#245b36] hover:bg-[#edf7f0]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Muat ulang
          </button>
        </div>

        <dl className="mt-5 grid gap-4 text-sm md:grid-cols-3">
          <div className="rounded-lg bg-[#f7faf8] p-3">
            <dt className="text-xs font-bold uppercase tracking-wide text-[#53675a]">Mitra penerima</dt>
            <dd className="mt-1 font-semibold text-[#173b2a]">{klaim.mitraPenerima?.nama}</dd>
            <dd className="text-xs text-[#53675a]">
              {klaim.mitraPenerima?.kota} · {klaim.mitraPenerima?.jumlahPenerimaManfaat} penerima manfaat
            </dd>
          </div>
          <div className="rounded-lg bg-[#f7faf8] p-3">
            <dt className="text-xs font-bold uppercase tracking-wide text-[#53675a]">Kuota harian hari ini</dt>
            <dd className="mt-1 font-semibold tabular-nums text-[#173b2a]">
              {kuota.terpakaiHariIni} / {kuota.kuotaHarianPorsi} porsi setara terpakai
            </dd>
            <div className="mt-2 h-2 rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={kuota.kuotaHarianPorsi} aria-valuenow={kuota.terpakaiHariIni}>
              <div className={`h-2 rounded-full ${kuota.melebihiKuota ? "bg-amber-500" : "bg-[#107333]"}`} style={{ width: `${kuotaPersen}%` }} />
            </div>
            <dd className="mt-1 text-xs text-[#53675a]">
              Sisa {kuota.sisaKuotaHariIni} porsi · klaim ini {kuota.totalPorsiKlaimIni} porsi setara
              {kuota.melebihiKuota ? (
                <span className="font-semibold text-amber-700">
                  {" "}· melebihi kuota{klaim.prioritas === "DARURAT" ? " (boleh override karena DARURAT)" : ""}
                </span>
              ) : null}
            </dd>
          </div>
          <div className="rounded-lg bg-[#f7faf8] p-3">
            <dt className="text-xs font-bold uppercase tracking-wide text-[#53675a]">Catatan kebutuhan</dt>
            <dd className="mt-1 text-[#365342]">{klaim.catatanKebutuhan || "—"}</dd>
          </div>
        </dl>

        {klaim.alasanPenolakan && (klaim.status === "DITOLAK" || klaim.status === "DIBATALKAN") ? (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <span className="font-semibold">{klaim.status === "DITOLAK" ? "Alasan penolakan" : "Alasan pembatalan"}:</span>{" "}
            {klaim.alasanPenolakan}
          </div>
        ) : null}

        <div className="mt-5 border-t border-[#edf2ed] pt-4">
          {actions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {actions.map((aksi) => {
                const config = actionConfig(aksi, klaim);
                return (
                  <button
                    key={aksi}
                    type="button"
                    disabled={pending !== null}
                    onClick={() => (config.needsReason ? setReasonFor(aksi) : void run(aksi))}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-wait disabled:opacity-60 ${config.className}`}
                  >
                    <span aria-hidden="true">{config.icon}</span>
                    {pending === aksi ? "Memproses..." : config.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[#53675a]">
              {klaim.status === "DIAMBIL_MITRA" || klaim.status === "DITOLAK" || klaim.status === "DIBATALKAN"
                ? "Klaim sudah berada di status akhir. Tidak ada aksi lanjutan."
                : "Tidak ada aksi yang tersedia untuk peran Anda pada status ini."}
            </p>
          )}
        </div>
      </header>

      <article className="rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2 p-5 pb-3">
          <h2 className="text-lg font-bold text-[#173b2a]">Item batch pangan</h2>
          <span className="rounded-full bg-[#edf7f0] px-3 py-1 text-xs font-bold text-[#107333]">
            Total {klaim.totalPorsi} porsi setara · {klaim.details.length} batch
          </span>
        </div>
        {klaim.details.length === 0 ? (
          <div className="p-5 pt-0"><EmptyState title="Klaim tidak memiliki item batch" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#edf2ed] text-sm">
              <thead className="bg-[#edf7f0] text-left text-xs font-bold uppercase tracking-wide text-[#365342]">
                <tr>
                  <th scope="col" className="px-4 py-3">Batch</th>
                  <th scope="col" className="px-4 py-3 text-right">Diminta</th>
                  <th scope="col" className="px-4 py-3 text-right">Stok tersedia</th>
                  <th scope="col" className="px-4 py-3">Kelayakan saat ini</th>
                  <th scope="col" className="px-4 py-3">Verifikasi item</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2ed]">
                {klaim.details.map((item) => {
                  const itemStatus = ITEM_STATUS[item.statusVerifikasiItem];
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-mono text-[11px] font-bold text-[#107333]">{item.batch.kodeBatch}</p>
                        <p className="font-semibold text-[#173b2a]">{item.batch.namaPangan}</p>
                        <p className="text-xs text-[#53675a]">{item.batch.donatur?.nama ?? ""}</p>
                        {item.batch.suhuPenyimpanan !== null && item.batch.suhuPenyimpanan !== undefined ? (
                          <p className="mt-0.5 text-[11px] text-[#53675a]">
                            QC: {item.batch.suhuPenyimpanan}°C · {item.batch.caraPenyimpanan || "Penyimpanan standar"}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        <p>{item.jumlahPorsi} {item.batch.satuan}</p>
                        <p className="text-[11px] font-normal text-[#53675a]">
                          = {item.setaraPorsi ?? item.jumlahPorsi * (item.batch.porsiPerSatuan ?? 1)} porsi setara
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p>{item.batch.stokTersedia} {item.batch.satuan}</p>
                        <p className="text-[11px] text-[#53675a]">
                          ({item.batch.porsiPerSatuan ?? 1} porsi/{item.batch.satuan})
                        </p>
                      </td>
                      <td className="px-4 py-3"><KelayakanBadges item={item} /></td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${itemStatus.className}`}>{itemStatus.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>

      <article className="rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] p-5">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#107333]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#173b2a]">Riwayat log distribusi</h2>
        </div>
        {logs.length === 0 ? (
          <div className="mt-4"><EmptyState title="Belum ada log distribusi" /></div>
        ) : (
          <ol className="mt-4 space-y-0 border-l-2 border-[#d9dedb] pl-5">
            {logs.map((log) => (
              <li key={log.id} className="relative pb-5 last:pb-0">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-[#107333] ring-2 ring-[#d9dedb]" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#edf7f0] px-2.5 py-0.5 text-[11px] font-bold text-[#245b36]">{log.aksi.replaceAll("_", " ")}</span>
                  <span className="text-xs tabular-nums text-[#53675a]">{formatWaktu(log.createdAt)}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  {log.statusSebelum ? <StatusBadge status={log.statusSebelum} /> : <span className="text-[#53675a]">(baru)</span>}
                  <ArrowRight className="h-3.5 w-3.5 text-[#53675a]" aria-label="menjadi" />
                  <StatusBadge status={log.statusSesudah} />
                </div>
                <p className="mt-2 text-sm leading-6 text-[#365342]"><RingkasanLog text={log.ringkasanPerubahan} /></p>
                <p className="mt-0.5 text-xs text-[#53675a]">Oleh {log.aktor?.nama ?? `Pengguna #${log.aktorId}`}{log.aktor?.role ? ` · ${log.aktor.role}` : ""}</p>
              </li>
            ))}
          </ol>
        )}
      </article>

      {reasonFor && reasonConfig ? (
        <ReasonModal
          title={`${reasonConfig.label} — ${klaim.nomorKlaim}`}
          description={
            reasonFor === "TOLAK"
              ? "Klaim akan ditolak dan tidak dapat diproses lagi. Tuliskan alasan penolakan."
              : klaim.status === "DISETUJUI_DISIAPKAN"
                ? "Klaim dibatalkan dan porsi dikembalikan ke stok batch yang belum kedaluwarsa. Tuliskan alasan pembatalan."
                : "Klaim dibatalkan sebelum disetujui (tanpa perubahan stok). Tuliskan alasan pembatalan."
          }
          confirmLabel={reasonConfig.label}
          isLoading={pending !== null}
          onCancel={() => setReasonFor(null)}
          onConfirm={(alasan) => void run(reasonFor, alasan)}
        />
      ) : null}
    </section>
  );
}
