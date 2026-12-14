"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { clientContainer } from "@/composition/clientContainer";
import type { AuthUser } from "@/domain/auth/AuthTypes";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import { BatchKelayakanPolicy } from "@/domain/pangan/BatchKelayakanPolicy";
import type { BatchInput, BatchPangan, Donatur, KategoriPangan } from "@/domain/pangan/PanganTypes";
import { DomainError } from "@/domain/errors/DomainError";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { EmptyState } from "@/presentation/components/feedback/EmptyState";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { ConfirmDialog } from "@/presentation/components/feedback/ConfirmDialog";
import { getKategoriImage } from "@/presentation/components/kategoriImage";
import { BatchQcModal } from "@/presentation/features/batch/BatchQcModal";
import { useAuth } from "@/presentation/providers/AuthProvider";

type Filters = { search: string; kategoriId: string; donaturId: string; qcStatus: string };
type FormState = Omit<BatchInput, "kategoriId" | "donaturId" | "stokAwal" | "stokMinimum" | "porsiPerSatuan"> & {
  kategoriId: string; donaturId: string; stokAwal: string; stokMinimum: string; porsiPerSatuan: string;
};
const INITIAL_FILTERS: Filters = { search: "", kategoriId: "", donaturId: "", qcStatus: "" };

function dateTimeLocal(value?: string) {
  const date = value ? new Date(value) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function newForm(user: AuthUser, batch?: BatchPangan): FormState {
  return {
    kodeBatch: batch?.kodeBatch ?? "", namaPangan: batch?.namaPangan ?? "",
    kategoriId: batch ? String(batch.kategoriId) : "", donaturId: String(batch?.donaturId ?? user.donaturId ?? ""),
    stokAwal: String(batch?.stokAwal ?? ""), stokMinimum: String(batch?.stokMinimum ?? 0),
    satuan: batch?.satuan ?? "", porsiPerSatuan: String(batch?.porsiPerSatuan ?? 1),
    waktuDiterima: dateTimeLocal(batch?.waktuDiterima),
    batasKonsumsi: dateTimeLocal(batch?.batasKonsumsi),
  };
}
function toInput(form: FormState, isDonatur: boolean): BatchInput {
  return {
    kodeBatch: form.kodeBatch.trim(), namaPangan: form.namaPangan.trim(),
    ...(isDonatur ? {} : { donaturId: Number(form.donaturId) }),
    kategoriId: Number(form.kategoriId), stokAwal: Number(form.stokAwal), stokMinimum: Number(form.stokMinimum),
    satuan: form.satuan, porsiPerSatuan: form.satuan === "Porsi" ? 1 : Math.max(1, Number(form.porsiPerSatuan) || 1),
    waktuDiterima: new Date(form.waktuDiterima ?? new Date().toISOString()).toISOString(),
    batasKonsumsi: new Date(form.batasKonsumsi).toISOString(),
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-[#243c2d]">{label}{children}</label>;
}

function BatchForm({
  user, batch, categories, donors, units, onCancel, onSubmit, saving,
}: {
  user: AuthUser; batch: BatchPangan | null; categories: KategoriPangan[]; donors: Donatur[];
  units: { value: string; label: string }[]; onCancel: () => void;
  onSubmit: (input: BatchInput) => Promise<void>; saving: boolean;
}) {
  const [form, setForm] = useState<FormState>(() => newForm(user, batch ?? undefined));
  const donor = donors.find((item) => item.id === user.donaturId);
  const update = (key: keyof FormState, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit(toInput(form, user.role === "DONATUR"));
  };
  return (
    <form id="batch-form" onSubmit={submit} className="rounded-2xl border border-[#bbeaca] bg-[#edf7f0] p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#107333]">Inventaris pangan</p><h2 className="mt-1 text-xl font-bold text-[#173b2a]">{batch ? "Ubah batch pangan" : "Tambah batch pangan"}</h2></div><button type="button" onClick={onCancel} aria-label="Tutup formulir" className="rounded-lg p-2 text-[#53675a] hover:bg-white"><X className="h-4 w-4" /></button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Kode batch"><input required value={form.kodeBatch} onChange={(e) => update("kodeBatch", e.target.value)} className="batch-input" /></Field>
        <Field label="Nama pangan"><input required value={form.namaPangan} onChange={(e) => update("namaPangan", e.target.value)} className="batch-input" /></Field>
        <Field label="Kategori pangan"><select required value={form.kategoriId} onChange={(e) => update("kategoriId", e.target.value)} className="batch-input"><option value="">Pilih kategori</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field>
        {user.role === "ADMIN_FOODBANK" ? <Field label="Donatur"><select required value={form.donaturId} onChange={(e) => update("donaturId", e.target.value)} className="batch-input"><option value="">Pilih donatur</option>{donors.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field> : <Field label="Donatur"><input readOnly value={donor?.nama ?? "Organisasi donatur"} className="batch-input bg-[#f0f3f1]" /></Field>}
        <Field label="Stok awal"><input type="number" min="1" required value={form.stokAwal} onChange={(e) => update("stokAwal", e.target.value)} className="batch-input" /></Field>
        <Field label="Batas stok kritis"><input type="number" min="0" required value={form.stokMinimum} onChange={(e) => update("stokMinimum", e.target.value)} className="batch-input" /></Field>
        <Field label="Satuan">
          <select
            required
            value={form.satuan}
            onChange={(e) => {
              const nextSatuan = e.target.value;
              setForm((current) => ({
                ...current,
                satuan: nextSatuan,
                porsiPerSatuan: nextSatuan === "Porsi" ? "1" : current.porsiPerSatuan,
              }));
            }}
            className="batch-input"
          >
            <option value="">Pilih satuan</option>
            {units.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </Field>
        <Field label={`Setara porsi per ${form.satuan || "satuan"}`}>
          <input
            type="number"
            min="1"
            max="1000"
            required
            disabled={form.satuan === "Porsi"}
            value={form.satuan === "Porsi" ? "1" : form.porsiPerSatuan}
            onChange={(e) => update("porsiPerSatuan", e.target.value)}
            className="batch-input disabled:bg-[#f0f3f1]"
          />
        </Field>
        <Field label="Waktu diterima"><input type="datetime-local" required value={form.waktuDiterima} onChange={(e) => update("waktuDiterima", e.target.value)} className="batch-input" /></Field>
        <Field label="Batas konsumsi"><input type="datetime-local" required value={form.batasKonsumsi} onChange={(e) => update("batasKonsumsi", e.target.value)} className="batch-input" /></Field>
      </div>
      <p className="mt-4 text-xs leading-5 text-[#53675a]">Perubahan pada data pangan atau penambahan stok akan meminta pemeriksaan QC ulang oleh Admin Foodbank.</p>
      <div className="mt-5 flex gap-2"><button disabled={saving} className="min-h-10 rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0e5b2b] disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan batch"}</button><button type="button" onClick={onCancel} className="min-h-10 rounded-lg border border-[#cbd3ce] bg-white px-4 py-2 text-sm font-semibold text-[#365342] hover:bg-[#f7faf8]">Batal</button></div>
    </form>
  );
}

export function BatchCatalog() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState<BatchPangan[]>([]);
  const [categories, setCategories] = useState<KategoriPangan[]>([]);
  const [donors, setDonors] = useState<Donatur[]>([]);
  const [options, setOptions] = useState<KlaimOptions | null>(null);
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<BatchPangan | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState<DomainError | Error | null>(null);
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BatchPangan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [qcBatch, setQcBatch] = useState<BatchPangan | null>(null);
  const [clock, setClock] = useState(() => new Date());

  const loadOptions = useCallback(async () => {
    try {
      const [categoriesResult, donorsResult, klaimOptions] = await Promise.all([
        clientContainer.master.kategori.list.execute(),
        clientContainer.master.donatur.list.execute(),
        clientContainer.options.klaim.execute(),
      ]);
      setCategories(categoriesResult); setDonors(donorsResult); setOptions(klaimOptions);
    } catch (reason) { setError(reason instanceof Error ? reason : new Error("Opsi katalog gagal dimuat.")); }
  }, []);

  const loadRows = useCallback(async (current: Filters) => {
    setLoading(true);
    setError(null);
    try {
      const data = await clientContainer.batch.list.execute({
        search: current.search || undefined,
        kategoriId: current.kategoriId ? Number(current.kategoriId) : undefined,
        donaturId: current.donaturId ? Number(current.donaturId) : undefined,
        qcStatus: current.qcStatus ? current.qcStatus as "LULUS" | "GAGAL" | "BELUM" : undefined,
      });
      setRows(data);
    } catch (reason) { setError(reason instanceof Error ? reason : new Error("Katalog gagal dimuat.")); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadOptions();
    void loadRows(INITIAL_FILTERS);
  }, [authLoading, loadOptions, loadRows, user]);
  useEffect(() => { const timer = window.setInterval(() => setClock(new Date()), 60_000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (!authLoading && !user) router.replace("/login"); }, [authLoading, router, user]);
  useEffect(() => {
    if (formOpen && editing) {
      document.getElementById("batch-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editing, formOpen]);

  const filteredRows = useMemo(() => rows.filter((batch) => user?.role !== "MITRA_PENERIMA" || BatchKelayakanPolicy.isLayakKlaim(batch, clock)), [clock, rows, user?.role]);

  if (authLoading || !user) return <LoadingState label={user ? "Memeriksa sesi..." : "Memuat katalog pangan..."} />;

  const applyFilters = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setError(null); void loadRows(filters); };
  const save = async (input: BatchInput) => {
    setSaving(true); setError(null); setNotice("");
    try {
      if (editing) await clientContainer.batch.update.execute({ id: editing.id, input });
      else await clientContainer.batch.create.execute(input);
      setFormOpen(false); setEditing(null); setNotice(`Batch berhasil ${editing ? "diperbarui" : "ditambahkan"}.`);
      await loadRows(filters);
    } catch (reason) { setError(reason instanceof Error ? reason : new Error("Batch gagal disimpan.")); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!deleteTarget) return;
    setError(null);
    setNotice("");
    setDeleting(true);
    try {
      await clientContainer.batch.delete.execute(deleteTarget.id);
      setNotice("Batch berhasil dihapus.");
      await loadRows(filters);
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Batch gagal dihapus."));
    } finally {
      setDeleteTarget(null);
      setDeleting(false);
    }
  };

  const stateLabel = (batch: BatchPangan) => {
    const qc = BatchKelayakanPolicy.getQcState(batch);
    return qc === "BELUM_QC" ? "BELUM_QC" : qc;
  };
  const badge = (label: string, tone: string) => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{label}</span>;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">Inventaris penyelamatan pangan</p><h1 className="mt-1 text-3xl font-bold tracking-[-0.03em] text-[#173b2a]">Katalog Batch Pangan</h1><p className="mt-1.5 text-sm leading-6 text-[#53675a]">Telusuri stok surplus, status pemeriksaan, dan batas konsumsi untuk menentukan langkah berikutnya.</p></div>{user.role !== "MITRA_PENERIMA" && <button onClick={() => { setEditing(null); setFormOpen(true); setError(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#107333] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0e5b2b]"><Plus className="h-4 w-4" />Tambah batch</button>}</header>
      {error && <AlertBanner message={error.message} code={error instanceof DomainError ? error.code : undefined} details={error instanceof DomainError ? error.details : undefined} />}
      {notice && <AlertBanner message={notice} variant="info" />}
      {formOpen && options && <BatchForm key={editing?.id ?? "new"} user={user} batch={editing} categories={categories} donors={donors} units={options.satuan} saving={saving} onCancel={() => { setFormOpen(false); setEditing(null); }} onSubmit={save} />}
      <form onSubmit={applyFilters} className="grid gap-3 rounded-2xl border border-[#d9dedb] bg-white p-4 shadow-[var(--shadow-card)] sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Cari pangan atau kode"><div className="relative"><Search className="absolute left-3 top-4 h-4 w-4 text-[#617164]" /><input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Mis. roti, BATCH-001" className="batch-input pl-9" /></div></Field>
        <Field label="Kategori"><select value={filters.kategoriId} onChange={(e) => setFilters({ ...filters, kategoriId: e.target.value })} className="batch-input"><option value="">Semua kategori</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field>
        <Field label="Donatur"><select value={filters.donaturId} onChange={(e) => setFilters({ ...filters, donaturId: e.target.value })} className="batch-input"><option value="">Semua donatur</option>{donors.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field>
        <Field label="Status QC"><select value={filters.qcStatus} onChange={(e) => setFilters({ ...filters, qcStatus: e.target.value })} className="batch-input"><option value="">Semua status</option>{options?.qcFilterOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
        <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#173b2a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#245b36]">Terapkan</button>
      </form>
      {loading ? <LoadingState label="Memuat katalog batch pangan..." /> : filteredRows.length === 0 ? <EmptyState title="Tidak ada batch yang cocok" description={user.role === "MITRA_PENERIMA" ? "Belum ada stok yang lolos QC dan masih dalam batas konsumsi." : "Ubah filter atau tambahkan batch surplus pangan baru."} action={user.role !== "MITRA_PENERIMA" ? <button onClick={() => { setEditing(null); setFormOpen(true); }} className="rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white">Tambah batch</button> : undefined} /> : (
        <div className="overflow-hidden rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)]"><div className="flex items-center justify-between border-b border-[#e3e8e5] px-5 py-4"><div><h2 className="font-bold text-[#173b2a]">Batch tersedia</h2><p className="mt-0.5 text-xs text-[#53675a]">{filteredRows.length} item{user.role === "MITRA_PENERIMA" ? " layak klaim" : " ditemukan"}</p></div><button onClick={() => void loadRows(filters)} className="text-sm font-semibold text-[#107333] hover:underline">Muat ulang</button></div>
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">{filteredRows.map((batch) => {
            const qc = stateLabel(batch); const expired = BatchKelayakanPolicy.isExpired(batch.batasKonsumsi, clock); const rawan = BatchKelayakanPolicy.isRawanBasi(batch.batasKonsumsi, clock); const critical = batch.stokTersedia <= batch.stokMinimum;
            return <article key={batch.id} className="group flex flex-col overflow-hidden rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)] transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-[#8adaa6] hover:shadow-[var(--shadow-card-hover)]">
              <div className="relative aspect-[16/9] overflow-hidden bg-[#f0f3f1]">
                <img src={getKategoriImage(batch.kategori?.kode, batch.kategori?.nama)} alt={batch.namaPangan} className={`size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${expired ? "grayscale" : ""}`} />
                <span className="absolute left-3 top-3 rounded-full bg-[#173b2a]/85 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-xs">{batch.kodeBatch}</span>
                <span className="absolute right-3 top-3">{badge(qc, qc === "LULUS" ? "bg-[#e9f8df] text-[#107333] shadow-xs" : qc === "GAGAL" ? "bg-rose-600 text-white shadow-xs" : "bg-white/95 text-[#365342] shadow-xs")}</span>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div><h3 className="text-lg font-bold tracking-[-0.02em] text-[#173b2a]">{batch.namaPangan}</h3><p className="mt-0.5 text-xs font-medium text-[#53675a]">{batch.kategori?.nama ?? "Kategori pangan"} · {batch.donatur?.nama ?? "Donatur"}</p></div>
                <div className="flex items-baseline justify-between rounded-xl bg-[#f7faf8] px-3 py-2.5"><span className="text-xs font-medium text-[#53675a]">Stok tersedia ({batch.porsiPerSatuan ?? 1} porsi/{batch.satuan})</span><strong className="text-xl tabular-nums text-[#173b2a]">{batch.stokTersedia} <span className="text-sm font-medium">{batch.satuan}</span></strong></div>
                <p className="-mt-2 text-right text-[11px] font-medium text-[#53675a]">Setara {(batch.stokTersedia * (batch.porsiPerSatuan ?? 1)).toLocaleString("id-ID")} porsi untuk kuota</p>
                <div className="flex flex-wrap gap-1.5">{expired && badge("Kedaluwarsa", "bg-rose-100 text-rose-800")}{rawan && badge("Rawan Basi (≤ 3 jam)", "bg-[#fff6da] text-[#6b4e00]")}{critical && badge("Stok Kritis", "bg-orange-100 text-orange-900")}{!expired && !rawan && !critical && BatchKelayakanPolicy.isLayakKlaim(batch, clock) && badge("Layak diklaim", "bg-[#edf7f0] text-[#107333]")}</div>
                <dl className="grid grid-cols-2 gap-3 border-t border-[#e3e8e5] pt-3 text-sm"><div><dt className="text-xs text-[#53675a]">Batas konsumsi</dt><dd className={`mt-1 font-semibold tabular-nums ${expired ? "text-rose-700" : "text-[#173b2a]"}`}>{BatchKelayakanPolicy.formatSisaWaktu(batch.batasKonsumsi, clock)}</dd></div><div><dt className="text-xs text-[#53675a]">Stok minimum</dt><dd className="mt-1 font-semibold tabular-nums text-[#173b2a]">{batch.stokMinimum} {batch.satuan}</dd></div><div className="col-span-2"><dt className="text-xs text-[#53675a]">Status pemeriksaan (checklist operasional)</dt><dd className="mt-1 font-medium text-[#365342]">{qc === "LULUS" ? `${batch.hasilQc?.length ?? 4}/4 kriteria lulus` : qc === "GAGAL" ? "Ada kriteria QC gagal" : `${batch.hasilQc?.length ?? 0}/4 kriteria diperiksa`}</dd>{batch.suhuPenyimpanan !== null && batch.suhuPenyimpanan !== undefined && <dd className="mt-1 text-xs text-[#53675a]">Suhu {batch.suhuPenyimpanan}°C · {batch.caraPenyimpanan || "Penyimpanan standar"}{batch.catatanQc ? ` · ${batch.catatanQc}` : ""}</dd>}</div></dl>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#e3e8e5] pt-3">{user.role === "ADMIN_FOODBANK" ? <button onClick={() => setQcBatch(batch)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#bbeaca] bg-[#edf7f0] px-3 py-2 text-xs font-semibold text-[#107333] transition-colors hover:bg-[#dcf5e5]"><ClipboardCheck className="h-4 w-4" />Periksa QC</button> : <span />}{user.role !== "MITRA_PENERIMA" && <div className="flex gap-2"><button onClick={() => { setEditing(batch); setFormOpen(true); setError(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-xs font-semibold text-[#245b36] hover:bg-[#edf7f0]"><Pencil className="h-3.5 w-3.5" />Edit</button><button onClick={() => setDeleteTarget(batch)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Hapus</button></div>}</div>
              </div>
            </article>;
          })}</div>
        </div>
      )}
      {deleteTarget && <ConfirmDialog title="Hapus batch pangan?" description={`Batch ${deleteTarget.kodeBatch} - ${deleteTarget.namaPangan} akan dihapus. Tindakan ini tidak dapat dibatalkan.`} isLoading={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void remove()} />}
      {qcBatch && user.role === "ADMIN_FOODBANK" && <BatchQcModal batch={qcBatch} onClose={() => setQcBatch(null)} onSaved={() => loadRows(filters)} />}
      {user.role === "DONATUR" && <p className="text-xs leading-5 text-[#617164]">Pemeriksaan QC dilakukan oleh Admin Foodbank. Perubahan pada identitas pangan atau penambahan stok akan mengembalikan status batch ke antrean pemeriksaan.</p>}
    </section>
  );
}
