"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Send, Trash2 } from "lucide-react";
import { clientContainer } from "@/composition/clientContainer";
import { DomainError } from "@/domain/errors/DomainError";
import type { PrioritasKlaim } from "@/domain/klaim/KlaimTypes";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import { BatchKelayakanPolicy } from "@/domain/pangan/BatchKelayakanPolicy";
import type { BatchPangan, MitraPenerima } from "@/domain/pangan/PanganTypes";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { EmptyState } from "@/presentation/components/feedback/EmptyState";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { useAuth } from "@/presentation/providers/AuthProvider";

interface ItemRow {
  key: number;
  batchId: string;
  jumlahPorsi: string;
}

let rowSeq = 0;
const newRow = (): ItemRow => ({ key: ++rowSeq, batchId: "", jumlahPorsi: "1" });

function isBatchLayak(batch: BatchPangan): boolean {
  return batch.isLayakKlaim ?? BatchKelayakanPolicy.isLayakKlaim(batch);
}

export function KlaimFormView() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [options, setOptions] = useState<KlaimOptions | null>(null);
  const [mitraList, setMitraList] = useState<MitraPenerima[]>([]);
  const [batches, setBatches] = useState<BatchPangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<Error | null>(null);

  const [prioritas, setPrioritas] = useState<string>("");
  const [mitraPenerimaId, setMitraPenerimaId] = useState("");
  const [catatan, setCatatan] = useState("");
  const [rows, setRows] = useState<ItemRow[]>(() => [newRow()]);
  const [showAll, setShowAll] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<Error | null>(null);

  const allowed = user?.role === "MITRA_PENERIMA" || user?.role === "ADMIN_FOODBANK";
  const isMitra = user?.role === "MITRA_PENERIMA";

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, router, user]);

  useEffect(() => {
    if (authLoading || !user || !allowed) return;
    let active = true;
    setLoading(true);
    Promise.all([
      clientContainer.options.klaim.execute(),
      clientContainer.master.mitra.list.execute(),
      clientContainer.batch.list.execute({}),
    ])
      .then(([klaimOptions, mitra, batchList]) => {
        if (!active) return;
        setOptions(klaimOptions);
        setMitraList(mitra);
        setBatches(batchList);
        setPrioritas((current) => current || klaimOptions.prioritas[0]?.value || "");
        if (user.role === "MITRA_PENERIMA" && user.mitraPenerimaId) {
          setMitraPenerimaId(String(user.mitraPenerimaId));
        }
        setLoadError(null);
      })
      .catch((reason: unknown) => {
        if (active) setLoadError(reason instanceof Error ? reason : new Error("Data formulir gagal dimuat."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [allowed, authLoading, user]);

  const batchById = useMemo(() => new Map(batches.map((batch) => [String(batch.id), batch])), [batches]);
  const qcLabels = useMemo(
    () => new Map((options?.qcFilterOptions ?? []).map((item) => [item.value, item.label])),
    [options?.qcFilterOptions],
  );
  const visibleBatches = useMemo(
    () => (showAll ? batches : batches.filter(isBatchLayak)),
    [batches, showAll],
  );
  const selectedMitra = mitraList.find((mitra) => String(mitra.id) === mitraPenerimaId);
  const totalPorsi = rows.reduce((sum, row) => {
    const selected = batchById.get(row.batchId);
    const qty = Number(row.jumlahPorsi) || 0;
    return sum + qty * (selected?.porsiPerSatuan ?? 1);
  }, 0);
  const isDarurat = prioritas === "DARURAT";

  const updateRow = (key: number, patch: Partial<ItemRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const batchLabel = (batch: BatchPangan) => {
    const qc = batch.qcStatus ?? BatchKelayakanPolicy.getQcState(batch);
    const factor = batch.porsiPerSatuan ?? 1;
    const conv = factor > 1 ? ` (1=${factor} porsi)` : "";
    return `${batch.kodeBatch} · ${batch.namaPangan} — sisa ${batch.stokTersedia} ${batch.satuan}${conv} · ${BatchKelayakanPolicy.formatSisaWaktu(batch.batasKonsumsi)} · QC: ${qcLabels.get(qc) ?? qc}`;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await clientContainer.klaim.create.execute({
        prioritas: prioritas as PrioritasKlaim,
        ...(isMitra ? {} : { mitraPenerimaId: Number(mitraPenerimaId) || 0 }),
        catatanKebutuhan: catatan,
        items: rows.map((row) => ({ batchId: Number(row.batchId) || 0, jumlahPorsi: Number(row.jumlahPorsi) })),
      });
      router.push(`/klaim/${created.id}`);
    } catch (reason) {
      setSubmitError(reason instanceof Error ? reason : new Error("Klaim gagal diajukan."));
      setSubmitting(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (authLoading || !user) {
    return <LoadingState label={authLoading ? "Memeriksa sesi..." : "Mengalihkan ke halaman masuk..."} />;
  }

  if (!allowed) {
    return (
      <section className="space-y-4">
        <AlertBanner
          message="Hanya mitra penerima dan admin food bank yang dapat mengajukan klaim."
          code="ROLE_NOT_ALLOWED"
        />
        <Link href="/klaim" className="text-sm font-semibold text-[#107333] hover:underline">
          Kembali ke daftar klaim
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <header>
        <Link href="/klaim" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#107333] hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Daftar klaim
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#173b2a]">Ajukan Klaim Baru</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#53675a]">
          Pilih satu atau beberapa batch untuk diajukan.
        </p>
      </header>

      {submitError ? (
        <AlertBanner
          message={submitError.message}
          code={submitError instanceof DomainError ? submitError.code : undefined}
          details={submitError instanceof DomainError ? submitError.details : undefined}
        />
      ) : null}
      {loadError ? (
        <AlertBanner
          message={loadError.message}
          code={loadError instanceof DomainError ? loadError.code : undefined}
        />
      ) : null}

      {loading ? (
        <LoadingState label="Memuat pilihan prioritas, mitra, dan batch..." />
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-4 rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] p-5 md:grid-cols-2">
            <label className="block text-sm font-semibold text-[#243c2d]">
              Prioritas
              <select value={prioritas} onChange={(e) => setPrioritas(e.target.value)} className="batch-input" required>
                {options?.prioritas.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-[#243c2d]">
              Mitra penerima
              <select
                value={mitraPenerimaId}
                onChange={(e) => setMitraPenerimaId(e.target.value)}
                disabled={isMitra}
                className="batch-input disabled:bg-[#f7faf8]"
                required={!isMitra}
              >
                <option value="">Pilih mitra penerima</option>
                {mitraList.map((mitra) => (
                  <option key={mitra.id} value={mitra.id}>{mitra.nama} ({mitra.kota})</option>
                ))}
              </select>
              {selectedMitra ? (
                <span className="mt-1 block text-xs font-normal text-[#53675a]">
                  Kuota harian {selectedMitra.kuotaHarianPorsi} porsi · {selectedMitra.jumlahPenerimaManfaat} penerima manfaat
                  {isMitra ? " · terkunci ke organisasi Anda" : ""}
                </span>
              ) : null}
            </label>
            <label className="block text-sm font-semibold text-[#243c2d] md:col-span-2">
              {isDarurat ? (
                <>Alasan kebutuhan darurat <span className="font-normal text-rose-700">(wajib minimal 5 karakter untuk akuntabilitas override)</span></>
              ) : (
                <>Catatan kebutuhan <span className="font-normal text-[#53675a]">(opsional)</span></>
              )}
              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                rows={3}
                maxLength={1000}
                minLength={isDarurat ? 5 : undefined}
                required={isDarurat}
                placeholder={isDarurat ? "Jelaskan kondisi mendesak yang membenarkan prioritas DARURAT" : "Contoh: makan malam untuk 40 anak panti"}
                className="batch-input"
              />
            </label>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#173b2a]">Item batch pangan</h2>
                <p className="text-xs text-[#53675a]">
                  {visibleBatches.length} dari {batches.length} batch ditampilkan.
                </p>
              </div>
              {!isMitra ? <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#365342]">
                <input
                  type="checkbox"
                  checked={showAll}
                  onChange={(e) => setShowAll(e.target.checked)}
                  className="h-4 w-4 accent-[#107333]"
                />
                Tampilkan semua batch (termasuk kedaluwarsa, gagal/belum QC)
              </label> : null}
            </div>

            {batches.length === 0 ? (
              <EmptyState title="Belum ada batch pangan" description="Donatur perlu mencatat batch terlebih dahulu." />
            ) : null}

            <ol className="space-y-3">
              {rows.map((row, index) => {
                const selected = batchById.get(row.batchId);
                const chosenElsewhere = new Set(rows.filter((r) => r.key !== row.key).map((r) => r.batchId));
                const listed = selected && !visibleBatches.includes(selected) ? [selected, ...visibleBatches] : visibleBatches;
                const porsi = Number(row.jumlahPorsi) || 0;
                return (
                  <li key={row.key} className="rounded-lg border border-[#d9dedb] bg-[#f7faf8] p-3">
                    <div className="grid gap-3 md:grid-cols-[1fr_9rem_auto] md:items-end">
                      <label className="block text-sm font-semibold text-[#243c2d]">
                        Batch #{index + 1}
                        <select
                          value={row.batchId}
                          onChange={(e) => updateRow(row.key, { batchId: e.target.value })}
                          className="batch-input"
                          required
                        >
                          <option value="">Pilih batch pangan</option>
                          {listed.map((batch) => (
                            <option key={batch.id} value={batch.id} disabled={chosenElsewhere.has(String(batch.id))}>
                              {batchLabel(batch)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-semibold text-[#243c2d]">
                        Jumlah {selected?.satuan ? `(${selected.satuan})` : "satuan"}
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={row.jumlahPorsi}
                          onChange={(e) => updateRow(row.key, { jumlahPorsi: e.target.value })}
                          className="batch-input tabular-nums"
                          required
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                        disabled={rows.length === 1}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Hapus item batch #${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" /> Hapus
                      </button>
                    </div>
                    {selected ? (
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[#365342] ring-1 ring-[#d9dedb]">
                          {selected.donatur?.nama ?? "Donatur"} · {selected.kategori?.nama ?? "Kategori"}
                        </span>
                        <span className="rounded-full bg-[#edf7f0] px-2.5 py-0.5 font-semibold text-[#107333]">
                          Setara {porsi * (selected.porsiPerSatuan ?? 1)} porsi ({selected.porsiPerSatuan ?? 1} porsi/{selected.satuan})
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 font-semibold ${isBatchLayak(selected) ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>
                          {isBatchLayak(selected) ? "Layak diklaim" : "Tidak layak diklaim"}
                        </span>
                        {porsi > selected.stokTersedia ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                            Melebihi sisa stok ({selected.stokTersedia} {selected.satuan})
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf2ed] pt-4">
              <button
                type="button"
                onClick={() => setRows((current) => [...current, newRow()])}
                disabled={rows.length >= batches.length}
                className="inline-flex items-center gap-2 rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-sm font-semibold text-[#245b36] hover:bg-[#edf7f0] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Tambah item batch
              </button>
              <p className="text-sm text-[#365342]">
                Total: <span className="font-bold tabular-nums text-[#173b2a]">{totalPorsi}</span> porsi setara dari{" "}
                <span className="tabular-nums">{rows.length}</span> item
                {selectedMitra && totalPorsi > selectedMitra.kuotaHarianPorsi ? (
                  <span className="ml-2 font-semibold text-amber-700">
                    · melebihi kuota harian ({selectedMitra.kuotaHarianPorsi})
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Link href="/klaim" className="rounded-lg border border-[#cbd3ce] bg-white px-4 py-2.5 text-sm font-semibold text-[#365342] hover:bg-[#edf7f0]">
              Batal
            </Link>
            <button
              type="submit"
              disabled={submitting || !!loadError}
              className="inline-flex items-center gap-2 rounded-lg bg-[#107333] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0e5b2b] disabled:cursor-wait disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Mengajukan..." : "Ajukan Klaim"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
