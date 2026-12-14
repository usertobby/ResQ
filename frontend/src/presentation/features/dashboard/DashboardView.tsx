"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Activity,
  ClipboardList,
  Clock,
  HeartHandshake,
  PackageCheck,
  Pause,
  Play,
  RefreshCw,
  UtensilsCrossed,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { clientContainer } from "@/composition/clientContainer";
import type { SelectOption } from "@/domain/common/CommonTypes";
import { DomainError } from "@/domain/errors/DomainError";
import type {
  DashboardFilters,
  DashboardSummary,
  PrioritasKlaim,
  StatusKlaim,
} from "@/domain/klaim/KlaimTypes";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import { BatchKelayakanPolicy } from "@/domain/pangan/BatchKelayakanPolicy";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { EmptyState } from "@/presentation/components/feedback/EmptyState";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { createLatestRequest } from "@/presentation/components/latestRequest";
import { useAuth } from "@/presentation/providers/AuthProvider";

interface FilterState {
  status: string;
  prioritas: string;
  mitraPenerimaId: string;
  kategoriId: string;
  donaturId: string;
}

const INITIAL_FILTERS: FilterState = {
  status: "",
  prioritas: "",
  mitraPenerimaId: "",
  kategoriId: "",
  donaturId: "",
};

const WARNING_TABS = [
  { key: "rawanBasi", label: "Rawan Basi (≤ 3 jam)" },
  { key: "stokKritis", label: "Stok Kritis" },
  { key: "belumQc", label: "Belum QC" },
  { key: "gagalQc", label: "Gagal QC" },
  { key: "kedaluwarsa", label: "Kedaluwarsa" },
] as const;

type WarningTab = (typeof WARNING_TABS)[number]["key"];

const PIE_COLORS = ["#6e7873", "#0ea5e9", "#ffd037", "#1bac4b", "#f43f5e", "#9aa5a0"];

function toDashboardFilters(filters: FilterState): DashboardFilters {
  return {
    ...(filters.status ? { status: filters.status as StatusKlaim } : {}),
    ...(filters.prioritas ? { prioritas: filters.prioritas as PrioritasKlaim } : {}),
    ...(filters.mitraPenerimaId ? { mitraPenerimaId: Number(filters.mitraPenerimaId) } : {}),
    ...(filters.kategoriId ? { kategoriId: Number(filters.kategoriId) } : {}),
    ...(filters.donaturId ? { donaturId: Number(filters.donaturId) } : {}),
  };
}

function toQueryString(filters: FilterState): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.prioritas) query.set("prioritas", filters.prioritas);
  if (filters.mitraPenerimaId) query.set("mitraPenerimaId", filters.mitraPenerimaId);
  if (filters.kategoriId) query.set("kategoriId", filters.kategoriId);
  if (filters.donaturId) query.set("donaturId", filters.donaturId);
  return query.toString();
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatClock(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatLogTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const day = date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
  return `${day} ${formatClock(date)}`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-[#243c2d]">
      {label}
      {children}
    </label>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  highlight = false,
}: {
  label: string;
  value: number;
  hint: string;
  icon: ReactNode;
  highlight?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-5 shadow-[var(--shadow-card)] ${
        highlight ? "border-[#bbeaca] bg-[#edf7f0]" : "border-[#d9dedb] bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#53675a]">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-[-0.03em] tabular-nums text-[#173b2a]">
            {value.toLocaleString("id-ID")}
          </p>
        </div>
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl text-[#107333] ${
            highlight ? "bg-white shadow-xs" : "bg-[#edf7f0]"
          }`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-[#53675a]">{hint}</p>
    </article>
  );
}

export function DashboardView() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activeFilters, setActiveFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [options, setOptions] = useState<KlaimOptions | null>(null);
  const [kategoriOptions, setKategoriOptions] = useState<SelectOption[]>([]);
  const [donaturOptions, setDonaturOptions] = useState<SelectOption[]>([]);
  const [mitraOptions, setMitraOptions] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<DomainError | Error | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [warningTab, setWarningTab] = useState<WarningTab>("rawanBasi");
  const [releasingOverdue, setReleasingOverdue] = useState(false);
  const [releaseNotice, setReleaseNotice] = useState<string | null>(null);

  const activeFiltersRef = useRef(activeFilters);
  const requests = useRef(createLatestRequest());
  useEffect(() => {
    activeFiltersRef.current = activeFilters;
  }, [activeFilters]);

  const loadSummary = useCallback(async (next: FilterState, mode: "initial" | "background") => {
    const isLatest = requests.current.start();
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);

    try {
      const data = await clientContainer.dashboard.execute(toDashboardFilters(next));
      if (!isLatest()) return;
      setSummary(data);
      setLastUpdated(new Date());
      setError(null);
    } catch (reason) {
      if (!isLatest()) return;
      setError(reason instanceof Error ? reason : new Error("Ringkasan dashboard gagal dimuat."));
    } finally {
      if (isLatest()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => () => requests.current.invalidate(), []);

  const loadOptions = useCallback(async () => {
    try {
      const [klaimOptions, kategori, donatur, mitra] = await Promise.all([
        clientContainer.options.klaim.execute(),
        clientContainer.options.kategori.execute(),
        clientContainer.options.donatur.execute(),
        clientContainer.options.mitra.execute(),
      ]);
      setOptions(klaimOptions);
      setKategoriOptions(kategori);
      setDonaturOptions(donatur);
      setMitraOptions(mitra);
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Opsi filter dashboard gagal dimuat."));
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, router, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadOptions();
    void loadSummary(INITIAL_FILTERS, "initial");
  }, [authLoading, loadOptions, loadSummary, user]);

  useEffect(() => {
    if (!user || paused) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void loadSummary(activeFiltersRef.current, "background");
    }, 10_000);

    return () => window.clearInterval(timer);
  }, [loadSummary, paused, user]);

  useEffect(() => {
    if (!user || paused) return;

    const refreshWhenVisible = () => {
      if (!document.hidden) void loadSummary(activeFiltersRef.current, "background");
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => document.removeEventListener("visibilitychange", refreshWhenVisible);
  }, [loadSummary, paused, user]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    activeFiltersRef.current = filters;
    setActiveFilters(filters);
    void loadSummary(filters, "initial");
  };

  const resetFilters = () => {
    activeFiltersRef.current = INITIAL_FILTERS;
    setFilters(INITIAL_FILTERS);
    setActiveFilters(INITIAL_FILTERS);
    void loadSummary(INITIAL_FILTERS, "initial");
  };

  const togglePause = () => {
    if (paused) void loadSummary(activeFiltersRef.current, "background");
    setPaused(!paused);
  };

  const releaseOverdue = async () => {
    setReleasingOverdue(true);
    setReleaseNotice(null);
    setError(null);
    try {
      const res = await clientContainer.klaim.releaseOverdue.execute();
      setReleaseNotice(
        res.releasedCount > 0
          ? `Melepas ${res.releasedCount} klaim no-show (${res.releasedClaimNumbers.join(", ")}); restock ${res.restockedPorsi} porsi setara.${res.skippedBatches.length > 0 ? ` Batch kedaluwarsa dilewati: ${res.skippedBatches.join(", ")}.` : ""}`
          : "Tidak ada klaim melewati tenggat yang perlu dilepas.",
      );
      await loadSummary(activeFiltersRef.current, "background");
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Gagal melepaskan klaim melewati tenggat."));
    } finally {
      setReleasingOverdue(false);
    }
  };

  const statusLabels = useMemo(
    () => new Map((options?.status ?? []).map((item) => [item.value, item.label])),
    [options?.status],
  );
  const listHref = useMemo(() => {
    const query = toQueryString(activeFilters);
    return query ? `/klaim?${query}` : "/klaim";
  }, [activeFilters]);

  if (authLoading || !user) {
    return <LoadingState label={authLoading ? "Memeriksa sesi..." : "Mengalihkan ke halaman masuk..."} />;
  }

  const totalStokLayak =
    summary?.stokPerKategori.reduce((sum, item) => sum + item.totalStokLayak, 0) ?? 0;
  const statusChartData =
    summary?.byStatus.map((item) => ({
      ...item,
      label: statusLabels.get(item.status) ?? item.status,
    })) ?? [];
  const warningItems = summary?.peringatanBatch[warningTab] ?? [];
  const activeWarning = WARNING_TABS.find((item) => item.key === warningTab) ?? WARNING_TABS[0];
  const lastUpdatedLabel = lastUpdated ? formatClock(lastUpdated) : "—";

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">
            Monitoring penyelamatan pangan
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.03em] text-[#173b2a]">
            Dashboard Monitoring
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#53675a]">
            Pantau stok, klaim, dan aktivitas penyaluran.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 text-right">
            <p className="text-xs font-semibold text-[#365342]">
              Terakhir diperbarui: <span className="tabular-nums">{lastUpdatedLabel}</span>
            </p>
            <p className="text-[11px] text-[#617164]">
              {paused
                ? "Polling dijeda manual."
                : "Otomatis setiap 10 detik; jeda saat tab tidak aktif."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSummary(activeFiltersRef.current, "background")}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-[#bdcfc0] bg-white px-3 py-2 text-sm font-semibold text-[#245b36] hover:bg-[#e9f8df] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh Manual
          </button>
          <button
            type="button"
            onClick={togglePause}
            className="inline-flex items-center gap-2 rounded-lg bg-[#173b2a] px-3 py-2 text-sm font-semibold text-white hover:bg-[#245b36]"
          >
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
            {paused ? "Lanjutkan" : "Pause"}
          </button>
        </div>
      </header>

      {error && (
        <AlertBanner
          message={error.message}
          code={error instanceof DomainError ? error.code : undefined}
          details={error instanceof DomainError ? error.details : undefined}
        />
      )}
      {releaseNotice && <AlertBanner variant="info" message={releaseNotice} />}

      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-2xl border border-[#d9dedb] bg-white p-4 shadow-[var(--shadow-card)] sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] lg:items-end"
      >
        <Field label="Status klaim">
          <select
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
            disabled={!options}
            className="batch-input"
          >
            <option value="">Semua status</option>
            {options?.status.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Prioritas">
          <select
            value={filters.prioritas}
            onChange={(event) => setFilters({ ...filters, prioritas: event.target.value })}
            disabled={!options}
            className="batch-input"
          >
            <option value="">Semua prioritas</option>
            {options?.prioritas.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Mitra penerima">
          <select
            value={filters.mitraPenerimaId}
            onChange={(event) => setFilters({ ...filters, mitraPenerimaId: event.target.value })}
            disabled={!options}
            className="batch-input"
          >
            <option value="">Semua mitra</option>
            {mitraOptions.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Kategori pangan">
          <select
            value={filters.kategoriId}
            onChange={(event) => setFilters({ ...filters, kategoriId: event.target.value })}
            disabled={!options}
            className="batch-input"
          >
            <option value="">Semua kategori</option>
            {kategoriOptions.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Donatur">
          <select
            value={filters.donaturId}
            onChange={(event) => setFilters({ ...filters, donaturId: event.target.value })}
            disabled={!options}
            className="batch-input"
          >
            <option value="">Semua donatur</option>
            {donaturOptions.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <button className="min-h-10 rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0e5b2b]">
            Terapkan
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-10 rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-sm font-semibold text-[#365342] hover:bg-[#edf7f0]"
          >
            Reset
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#bbeaca] bg-[#edf7f0] px-5 py-3.5">
        <p className="text-sm text-[#173b2a]">
          Lihat klaim dengan filter yang sama.
        </p>
        <Link
          href={listHref}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#173b2a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#245b36]"
        >
          Lihat di Daftar Terfilter
        </Link>
      </div>

      {loading && !summary ? (
        <LoadingState label="Memuat ringkasan dashboard lintas halaman..." />
      ) : !summary ? (
        <EmptyState
          title="Ringkasan dashboard belum tersedia"
          description="Periksa koneksi backend lalu muat ulang dashboard."
          action={
            <button
              onClick={() => void loadSummary(activeFilters, "initial")}
              className="rounded-lg bg-[#138a45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f7139]"
            >
              Coba lagi
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total klaim"
              value={summary.totalKlaim}
              hint="Semua klaim sesuai filter."
              icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
            />
            <StatCard
              label="Setara porsi diminta"
              value={summary.totalPorsiDiminta}
              hint="Dihitung dengan faktor konversi per satuan batch."
              icon={<UtensilsCrossed className="h-5 w-5" aria-hidden="true" />}
            />
            <StatCard
              label="Disiapkan (belum diambil)"
              value={summary.totalPorsiDisiapkan}
              hint="Sudah dipotong stok & menunggu diambil mitra (belum tersalurkan)."
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
            />
            <StatCard
              label="Sudah diambil mitra"
              value={summary.totalPorsiDiambil}
              hint="Indikator penyaluran serah terima (bukan bukti konsumsi akhir)."
              icon={<HeartHandshake className="h-5 w-5" aria-hidden="true" />}
              highlight
            />
          </div>

          <article className="rounded-2xl border border-[#d9dedb] bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#173b2a]">Dampak, Pemborosan &amp; Waktu Tunggu</h2>
                <p className="mt-1 text-xs text-[#617164]">
                  Indikator pembanding agar dampak diukur bersama sisa terbuang, keterlambatan, dan perbedaan satuan fisik.
                </p>
              </div>
              {user.role === "ADMIN_FOODBANK" && summary.dampak.klaimLewatTenggat > 0 ? (
                <button
                  type="button"
                  onClick={() => void releaseOverdue()}
                  disabled={releasingOverdue}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  {releasingOverdue
                    ? "Melepas stok..."
                    : `Lepas ${summary.dampak.klaimLewatTenggat} Klaim No-Show`}
                </button>
              ) : null}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-rose-800">Kedaluwarsa sebelum diambil</p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-900">
                  {summary.dampak.porsiKedaluwarsaStok.toLocaleString("id-ID")} porsi
                </p>
                <p className="mt-1 text-xs text-rose-800/80">
                  Gagal QC: {summary.dampak.porsiGagalQc.toLocaleString("id-ID")} porsi setara
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-900">Klaim tidak / belum diambil</p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-950">
                  {summary.dampak.klaimLewatTenggat} lewat tenggat
                </p>
                <p className="mt-1 text-xs text-amber-900/80">
                  Menunggu: {summary.dampak.klaimMenungguAmbil} ({summary.dampak.porsiLewatTenggat} porsi tertahan) · No-show dilepas: {summary.dampak.klaimNoShow}
                </p>
              </div>
              <div className="rounded-xl border border-[#d9dedb] bg-[#f7faf8] p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#365342]">Rata-rata waktu tunggu</p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#173b2a]">
                  {summary.dampak.rataRataJamTungguPersetujuan !== null ? `${summary.dampak.rataRataJamTungguPersetujuan} jam` : "—"}
                </p>
                <p className="mt-1 text-xs text-[#53675a]">
                  Ajuan → Siap · Siap → Diambil:{" "}
                  {summary.dampak.rataRataJamTungguPengambilan !== null ? `${summary.dampak.rataRataJamTungguPengambilan} jam` : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-[#bbeaca] bg-[#edf7f0] p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#107333]">Tingkat serah terima</p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#173b2a]">
                  {summary.dampak.rasioPenyaluranPersen !== null ? `${summary.dampak.rasioPenyaluranPersen}%` : "—"}
                </p>
                <p className="mt-1 text-xs text-[#53675a]">
                  Dari porsi diminta yang tercatat sudah diambil mitra.
                </p>
              </div>
            </div>

            {summary.satuanBreakdown.some((row) => row.dimintaUnit > 0 || row.stokLayakUnit > 0) ? (
              <div className="mt-4 overflow-x-auto rounded-xl border border-[#e3e8e5]">
                <table className="min-w-full divide-y divide-[#edf2ed] text-xs">
                  <thead className="bg-[#f7faf8] text-left font-bold uppercase tracking-wide text-[#365342]">
                    <tr>
                      <th className="px-3 py-2">Satuan fisik</th>
                      <th className="px-3 py-2 text-right">Diminta</th>
                      <th className="px-3 py-2 text-right">Disiapkan</th>
                      <th className="px-3 py-2 text-right">Diambil</th>
                      <th className="px-3 py-2 text-right">Stok layak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2ed] bg-white">
                    {summary.satuanBreakdown.map((row) => (
                      <tr key={row.satuan}>
                        <td className="px-3 py-2 font-semibold text-[#173b2a]">{row.satuan}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.dimintaUnit.toLocaleString("id-ID")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.disiapkanUnit.toLocaleString("id-ID")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.diambilUnit.toLocaleString("id-ID")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.stokLayakUnit.toLocaleString("id-ID")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </article>

          <div className="grid gap-4 xl:grid-cols-2">
            <article className="rounded-2xl border border-[#d9dedb] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#173b2a]">Stok layak per kategori</h2>
                  <p className="mt-1 text-xs text-[#617164]">
                    Hanya batch yang lolos QC, belum kedaluwarsa, dan masih memiliki stok.
                  </p>
                </div>
                <span className="rounded-full bg-[#e9f8df] px-3 py-1 text-xs font-bold text-[#138a45]">
                  {totalStokLayak.toLocaleString("id-ID")} porsi setara
                </span>
              </div>
              <div className="mt-4 h-72 w-full">
                {totalStokLayak > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={summary.stokPerKategori}
                      margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5eee5" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="nama"
                        width={160}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip cursor={{ fill: "#f3f8f1" }} />
                      <Bar
                        dataKey="totalStokLayak"
                        name="Stok layak"
                        fill="#1bac4b"
                        radius={[0, 6, 6, 0]}
                        maxBarSize={34}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    title="Belum ada stok layak"
                    description="Batch harus lolos 4 kriteria QC dan masih dalam batas konsumsi."
                  />
                )}
              </div>
            </article>

            <article className="rounded-2xl border border-[#d9dedb] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#173b2a]">Distribusi status klaim</h2>
                  <p className="mt-1 text-xs text-[#617164]">
                    Klaim berdasarkan status saat ini.
                  </p>
                </div>
                <span className="rounded-full bg-[#e9f8df] px-3 py-1 text-xs font-bold text-[#138a45]">
                  {summary.totalKlaim.toLocaleString("id-ID")} klaim
                </span>
              </div>
              <div className="mt-4 h-72 w-full">
                {summary.totalKlaim > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="46%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={2}
                      >
                        {statusChartData.map((item, index) => (
                          <Cell key={item.status} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend
                        verticalAlign="bottom"
                        height={44}
                        wrapperStyle={{ fontSize: 12 }}
                        iconType="circle"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    title="Belum ada klaim"
                    description="Klaim yang diajukan akan muncul pada distribusi status ini."
                  />
                )}
              </div>
            </article>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
            <article className="rounded-2xl border border-[#d9dedb] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#6b4e00]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#173b2a]">Panel peringatan batch</h2>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {WARNING_TABS.map((tab) => {
                  const count = summary.peringatanBatch[tab.key].length;
                  const active = tab.key === warningTab;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setWarningTab(tab.key)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#107333] bg-[#107333] text-white"
                          : "border-[#d9dedb] bg-[#f7faf8] text-[#365342] hover:border-[#8adaa6] hover:bg-[#edf7f0]"
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                {warningItems.length > 0 ? (
                  <ul className="divide-y divide-[#edf2ed]">
                    {warningItems.map((batch) => (
                      <li key={batch.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] font-bold text-[#138a45]">
                            {batch.kodeBatch}
                          </p>
                          <p className="truncate text-sm font-semibold text-[#173b2a]">
                            {batch.namaPangan}
                          </p>
                          <p className="mt-0.5 text-xs text-[#617164]">
                            {batch.donatur?.nama ?? "Donatur"} · {batch.kategori?.nama ?? "Kategori"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold tabular-nums text-[#173b2a]">
                            {batch.stokTersedia} {batch.satuan}
                          </p>
                          <p
                            className={`mt-0.5 text-xs font-semibold ${
                              BatchKelayakanPolicy.isExpired(batch.batasKonsumsi)
                                ? "text-rose-700"
                                : "text-[#53675a]"
                            }`}
                          >
                            {BatchKelayakanPolicy.formatSisaWaktu(batch.batasKonsumsi)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#617164]">
                            Minimum {batch.stokMinimum} {batch.satuan}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    title={`Tidak ada batch pada ${activeWarning.label.toLowerCase()}`}
                    description="Semua batch pada kategori peringatan ini sedang aman."
                  />
                )}
              </div>
            </article>

            <article className="rounded-2xl border border-[#d9dedb] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-[#107333]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#173b2a]">Log distribusi terbaru</h2>
              </div>
              <p className="mt-1 text-xs text-[#617164]">
                Delapan aktivitas terakhir yang memenuhi filter aktif.
              </p>
              <div className="mt-4">
                {summary.recentLogs.length > 0 ? (
                  <ol className="space-y-3">
                    {summary.recentLogs.map((log) => (
                      <li key={log.id} className="rounded-lg border border-[#e5eee5] bg-[#fbfdf9] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[#e9f8df] px-2.5 py-0.5 text-[11px] font-bold text-[#245b36]">
                            {log.aksi.replaceAll("_", " ")}
                          </span>
                          <span className="text-[11px] tabular-nums text-[#617164]">
                            {formatLogTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-[#365342]">
                          {log.ringkasanPerubahan}
                        </p>
                        <p className="mt-1 text-[11px] text-[#617164]">
                          Oleh {log.aktor?.nama ?? "Sistem"}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <EmptyState
                    title="Belum ada log distribusi"
                    description="Aktivitas verifikasi, persetujuan, dan pengambilan akan tampil di sini."
                  />
                )}
              </div>
            </article>
          </div>
        </>
      )}

    </section>
  );
}
