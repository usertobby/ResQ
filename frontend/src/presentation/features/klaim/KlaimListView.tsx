"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Plus, Search } from "lucide-react";
import { clientContainer } from "@/composition/clientContainer";
import type { SelectOption } from "@/domain/common/CommonTypes";
import { DomainError } from "@/domain/errors/DomainError";
import type { KlaimListQuery, KlaimListResult, KlaimSortBy, SortOrder } from "@/domain/klaim/KlaimContracts";
import type { PrioritasKlaim, StatusKlaim } from "@/domain/klaim/KlaimTypes";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import { Pagination } from "@/presentation/components/Pagination";
import { PrioritasBadge, StatusBadge } from "@/presentation/components/StatusBadge";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { EmptyState } from "@/presentation/components/feedback/EmptyState";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { createLatestRequest } from "@/presentation/components/latestRequest";
import { useAuth } from "@/presentation/providers/AuthProvider";

const FILTER_KEYS = ["search", "status", "prioritas", "mitraPenerimaId", "kategoriId", "donaturId"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

function readQuery(params: URLSearchParams): KlaimListQuery {
  const num = (key: string) => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value > 0 ? value : undefined;
  };
  const sortOrder = params.get("sortOrder");
  return {
    search: params.get("search") || undefined,
    status: (params.get("status") || undefined) as StatusKlaim | undefined,
    prioritas: (params.get("prioritas") || undefined) as PrioritasKlaim | undefined,
    mitraPenerimaId: num("mitraPenerimaId"),
    kategoriId: num("kategoriId"),
    donaturId: num("donaturId"),
    sortBy: (params.get("sortBy") || undefined) as KlaimSortBy | undefined,
    sortOrder: sortOrder === "asc" || sortOrder === "desc" ? sortOrder : undefined,
    page: num("page") ?? 1,
  };
}

function formatTanggal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-[#243c2d]">
      {label}
      {children}
    </label>
  );
}

export function KlaimListView() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const query = useMemo(() => readQuery(new URLSearchParams(paramsKey)), [paramsKey]);

  const [searchInput, setSearchInput] = useState(query.search ?? "");
  const [result, setResult] = useState<KlaimListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [options, setOptions] = useState<KlaimOptions | null>(null);
  const [mitraOptions, setMitraOptions] = useState<SelectOption[]>([]);
  const [kategoriOptions, setKategoriOptions] = useState<SelectOption[]>([]);
  const [donaturOptions, setDonaturOptions] = useState<SelectOption[]>([]);
  const requests = useRef(createLatestRequest());

  useEffect(() => setSearchInput(query.search ?? ""), [query.search]);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, router, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    Promise.all([
      clientContainer.options.klaim.execute(),
      clientContainer.options.mitra.execute(),
      clientContainer.options.kategori.execute(),
      clientContainer.options.donatur.execute(),
    ])
      .then(([klaim, mitra, kategori, donatur]) => {
        if (!active) return;
        setOptions(klaim);
        setMitraOptions(mitra);
        setKategoriOptions(kategori);
        setDonaturOptions(donatur);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason : new Error("Opsi filter gagal dimuat."));
      });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const load = useCallback(async (next: KlaimListQuery) => {
    const isLatest = requests.current.start();
    setLoading(true);
    try {
      const data = await clientContainer.klaim.list.execute(next);
      if (!isLatest()) return;
      setResult(data);
      setError(null);
    } catch (reason) {
      if (!isLatest()) return;
      setError(reason instanceof Error ? reason : new Error("Daftar klaim gagal dimuat."));
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    void load(query);
    return () => requests.current.invalidate();
  }, [authLoading, load, query, user]);

  const pushParams = (changes: Record<string, string | undefined>, resetPage: boolean) => {
    const next = new URLSearchParams(paramsKey);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (resetPage) next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const setFilter = (key: FilterKey, value: string) => pushParams({ [key]: value }, true);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    pushParams({ search: searchInput.trim() }, true);
  };

  const resetAll = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  const sortOrder: SortOrder = query.sortOrder ?? "desc";
  const hasActiveFilter = FILTER_KEYS.some((key) => query[key] !== undefined);
  const canCreate = user?.role === "MITRA_PENERIMA" || user?.role === "ADMIN_FOODBANK";

  if (authLoading || !user) {
    return <LoadingState label={authLoading ? "Memeriksa sesi..." : "Mengalihkan ke halaman masuk..."} />;
  }

  const selectValue = (value: string | number | undefined) => (value === undefined ? "" : String(value));

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">Penyaluran pangan</p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.03em] text-[#173b2a]">Daftar Klaim Pangan</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#53675a]">
            Cari dan pantau klaim pangan.
          </p>
        </div>
        {canCreate ? (
          <Link
            href="/klaim/baru"
            className="inline-flex items-center gap-2 min-h-10 rounded-lg bg-[#107333] px-4 py-2.5 transition-colors text-sm font-semibold text-white hover:bg-[#0e5b2b]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ajukan Klaim Baru
          </Link>
        ) : null}
      </header>

      <div className="space-y-3 rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] p-4">
        <form onSubmit={submitSearch} className="flex flex-wrap items-end gap-2">
          <label className="min-w-64 flex-1 text-sm font-semibold text-[#243c2d]">
            Cari klaim
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 h-4 w-4 -translate-y-1/2 text-[#53675a]" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Nomor klaim, mitra, nama pangan, kode batch, atau catatan"
                className="batch-input pl-9"
              />
            </span>
          </label>
          <button className="min-h-10 rounded-lg bg-[#107333] px-4 py-2.5 transition-colors text-sm font-semibold text-white hover:bg-[#0e5b2b]">
            Cari
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg border border-[#cbd3ce] bg-white px-3 py-2.5 text-sm font-semibold text-[#365342] hover:bg-[#edf7f0]"
          >
            Reset semua
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 xl:items-end">
          <Field label="Status">
            <select value={selectValue(query.status)} onChange={(e) => setFilter("status", e.target.value)} disabled={!options} className="batch-input">
              <option value="">Semua status</option>
              {options?.status.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Prioritas">
            <select value={selectValue(query.prioritas)} onChange={(e) => setFilter("prioritas", e.target.value)} disabled={!options} className="batch-input">
              <option value="">Semua prioritas</option>
              {options?.prioritas.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Mitra penerima">
            <select value={selectValue(query.mitraPenerimaId)} onChange={(e) => setFilter("mitraPenerimaId", e.target.value)} className="batch-input">
              <option value="">Semua mitra</option>
              {mitraOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Kategori pangan">
            <select value={selectValue(query.kategoriId)} onChange={(e) => setFilter("kategoriId", e.target.value)} className="batch-input">
              <option value="">Semua kategori</option>
              {kategoriOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Donatur">
            <select value={selectValue(query.donaturId)} onChange={(e) => setFilter("donaturId", e.target.value)} className="batch-input">
              <option value="">Semua donatur</option>
              {donaturOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Urutkan">
            <select
              value={query.sortBy ?? "createdAt"}
              onChange={(e) => pushParams({ sortBy: e.target.value }, true)}
              disabled={!options}
              className="batch-input"
            >
              {(options?.sortOptions ?? []).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <button
            type="button"
            onClick={() => pushParams({ sortOrder: sortOrder === "desc" ? "asc" : "desc" }, true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#cbd3ce] bg-white px-3 py-2.5 text-sm font-semibold text-[#365342] hover:bg-[#edf7f0]"
            aria-label={`Arah urutan: ${sortOrder === "desc" ? "menurun" : "menaik"}. Klik untuk membalik.`}
          >
            {sortOrder === "desc" ? (
              <ArrowDownWideNarrow className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowUpNarrowWide className="h-4 w-4" aria-hidden="true" />
            )}
            {sortOrder === "desc" ? "Menurun" : "Menaik"}
          </button>
        </div>
      </div>

      {error ? (
        <AlertBanner
          message={error.message}
          code={error instanceof DomainError ? error.code : undefined}
          details={error instanceof DomainError ? error.details : undefined}
        />
      ) : null}

      {loading && !result ? (
        <LoadingState label="Memuat daftar klaim..." />
      ) : !result || result.data.length === 0 ? (
        <EmptyState
          title={query.search ? `Tidak ada klaim yang cocok dengan "${query.search}"` : "Belum ada klaim yang sesuai"}
          description={
            hasActiveFilter
              ? "Ubah kata kunci atau longgarkan filter untuk melihat klaim lainnya."
              : "Klaim yang diajukan mitra penerima akan tampil di sini."
          }
          action={
            hasActiveFilter ? (
              <button
                type="button"
                onClick={resetAll}
                className="rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0e5b2b]"
              >
                Hapus semua filter
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className={`overflow-x-auto rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            <table className="min-w-full divide-y divide-[#edf2ed] text-sm">
              <thead className="bg-[#edf7f0] text-left text-xs font-bold uppercase tracking-wide text-[#365342]">
                <tr>
                  <th scope="col" className="px-4 py-3">Nomor klaim</th>
                  <th scope="col" className="px-4 py-3">Mitra penerima</th>
                  <th scope="col" className="px-4 py-3">Prioritas</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Porsi setara</th>
                  <th scope="col" className="px-4 py-3">Item batch</th>
                  <th scope="col" className="px-4 py-3">Diajukan</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2ed]">
                {result.data.map((klaim) => (
                  <tr key={klaim.id} className="hover:bg-[#f7faf8]">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#107333]">
                      <Link href={`/klaim/${klaim.id}`} className="hover:underline">{klaim.nomorKlaim}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#173b2a]">{klaim.mitraPenerima?.nama ?? "—"}</p>
                      <p className="text-xs text-[#53675a]">{klaim.mitraPenerima?.kota ?? ""}</p>
                    </td>
                    <td className="px-4 py-3"><PrioritasBadge prioritas={klaim.prioritas} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={klaim.status} />
                        {klaim.status === "DISETUJUI_DISIAPKAN" && klaim.batasPengambilan && new Date(klaim.batasPengambilan).getTime() <= Date.now() ? (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                            Lewat tenggat
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#173b2a]">
                      {(() => {
                        const totalPorsi = klaim.totalPorsi ?? klaim.totalUnit ?? 0;
                        return (
                          <>
                            <p>{totalPorsi.toLocaleString("id-ID")} porsi</p>
                            {klaim.totalUnit !== undefined && klaim.totalUnit !== totalPorsi ? (
                              <p className="text-[11px] font-normal text-[#53675a]">
                                {klaim.totalUnit.toLocaleString("id-ID")} unit fisik
                              </p>
                            ) : null}
                          </>
                        );
                      })()}
                    </td>
                    <td className="max-w-56 px-4 py-3 text-xs text-[#53675a]">
                      <span className="line-clamp-2">
                        {klaim.details?.map((detail) => detail.batch?.namaPangan ?? `Batch #${detail.batchId}`).join(", ") || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[#53675a]">{formatTanggal(klaim.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/klaim/${klaim.id}`}
                        className="rounded-lg border border-[#cbd3ce] px-3 py-1.5 text-xs font-semibold text-[#245b36] hover:bg-[#edf7f0]"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            total={result.meta.total}
            limit={result.meta.limit}
            disabled={loading}
            onPageChange={(page) => pushParams({ page: page > 1 ? String(page) : undefined }, false)}
          />
        </>
      )}
    </section>
  );
}
