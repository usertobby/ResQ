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
import { BatchQcModal } from "@/presentation/features/batch/BatchQcModal";
import { useAuth } from "@/presentation/providers/AuthProvider";

type Filters = { search: string; kategoriId: string; donaturId: string; qcStatus: string };
type FormState = Omit<BatchInput, "kategoriId" | "donaturId" | "stokAwal" | "stokMinimum"> & {
  kategoriId: string; donaturId: string; stokAwal: string; stokMinimum: string;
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
    satuan: batch?.satuan ?? "", waktuDiterima: dateTimeLocal(batch?.waktuDiterima),
    batasKonsumsi: dateTimeLocal(batch?.batasKonsumsi),
  };
}
function toInput(form: FormState, isDonatur: boolean): BatchInput {
  return {
    kodeBatch: form.kodeBatch.trim(), namaPangan: form.namaPangan.trim(),
    ...(isDonatur ? {} : { donaturId: Number(form.donaturId) }),
    kategoriId: Number(form.kategoriId), stokAwal: Number(form.stokAwal), stokMinimum: Number(form.stokMinimum),
    satuan: form.satuan, waktuDiterima: new Date(form.waktuDiterima ?? new Date().toISOString()).toISOString(),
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
    <form id="batch-form" onSubmit={submit} className="rounded-xl border border-[#cfe2d1] bg-[#f3f8f1] p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#138a45]">Inventaris pangan</p><h2 className="mt-1 text-xl font-bold text-[#173b2a]">{batch ? "Ubah batch pangan" : "Tambah batch pangan"}</h2></div><button type="button" onClick={onCancel} aria-label="Tutup formulir" className="rounded-md p-2 text-[#53675a] hover:bg-white"><X className="h-4 w-4" /></button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Kode batch"><input required value={form.kodeBatch} onChange={(e) => update("kodeBatch", e.target.value)} className="batch-input" /></Field>
        <Field label="Nama pangan"><input required value={form.namaPangan} onChange={(e) => update("namaPangan", e.target.value)} className="batch-input" /></Field>
        <Field label="Kategori pangan"><select required value={form.kategoriId} onChange={(e) => update("kategoriId", e.target.value)} className="batch-input"><option value="">Pilih kategori</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field>
        {user.role === "ADMIN_FOODBANK" ? <Field label="Donatur"><select required value={form.donaturId} onChange={(e) => update("donaturId", e.target.value)} className="batch-input"><option value="">Pilih donatur</option>{donors.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field> : <Field label="Donatur"><input readOnly value={donor?.nama ?? "Organisasi donatur"} className="batch-input bg-[#edf2ed]" /></Field>}
        <Field label="Stok awal"><input type="number" min="1" required value={form.stokAwal} onChange={(e) => update("stokAwal", e.target.value)} className="batch-input" /></Field>
        <Field label="Batas stok kritis"><input type="number" min="0" required value={form.stokMinimum} onChange={(e) => update("stokMinimum", e.target.value)} className="batch-input" /></Field>
        <Field label="Satuan"><select required value={form.satuan} onChange={(e) => update("satuan", e.target.value)} className="batch-input"><option value="">Pilih satuan</option>{units.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
        <Field label="Waktu diterima"><input type="datetime-local" required value={form.waktuDiterima} onChange={(e) => update("waktuDiterima", e.target.value)} className="batch-input" /></Field>
        <Field label="Batas konsumsi"><input type="datetime-local" required value={form.batasKonsumsi} onChange={(e) => update("batasKonsumsi", e.target.value)} className="batch-input" /></Field>
      </div>
      <p className="mt-4 text-xs leading-5 text-[#617164]">Perubahan pada data pangan atau penambahan stok akan meminta pemeriksaan QC ulang oleh Admin Foodbank.</p>
      <div className="mt-5 flex gap-2"><button disabled={saving} className="rounded-lg bg-[#138a45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f7139] disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan batch"}</button><button type="button" onClick={onCancel} className="rounded-lg border border-[#bdcfc0] bg-white px-4 py-2.5 text-sm font-semibold text-[#365342]">Batal</button></div>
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
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.08em] text-[#138a45]">Inventaris penyelamatan pangan</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-[#173b2a]">Katalog Batch Pangan</h1><p className="mt-2 text-sm leading-6 text-[#53675a]">Telusuri stok surplus, status pemeriksaan, dan batas konsumsi untuk menentukan langkah berikutnya.</p></div>{user.role !== "MITRA_PENERIMA" && <button onClick={() => { setEditing(null); setFormOpen(true); setError(null); }} className="inline-flex items-center gap-2 rounded-lg bg-[#138a45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f7139]"><Plus className="h-4 w-4" />Tambah batch</button>}</header>
      {error && <AlertBanner message={error.message} code={error instanceof DomainError ? error.code : undefined} details={error instanceof DomainError ? error.details : undefined} />}
      {notice && <AlertBanner message={notice} variant="info" />}
      {formOpen && options && <BatchForm key={editing?.id ?? "new"} user={user} batch={editing} categories={categories} donors={donors} units={options.satuan} saving={saving} onCancel={() => { setFormOpen(false); setEditing(null); }} onSubmit={save} />}
      <form onSubmit={applyFilters} className="grid gap-3 rounded-xl border border-[#dce8dc] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Cari pangan atau kode"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-[#617164]" /><input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Mis. roti, BATCH-001" className="batch-input pl-9" /></div></Field>
        <Field label="Kategori"><select value={filters.kategoriId} onChange={(e) => setFilters({ ...filters, kategoriId: e.target.value })} className="batch-input"><option value="">Semua kategori</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field>
        <Field label="Donatur"><select value={filters.donaturId} onChange={(e) => setFilters({ ...filters, donaturId: e.target.value })} className="batch-input"><option value="">Semua donatur</option>{donors.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></Field>
        <Field label="Status QC"><select value={filters.qcStatus} onChange={(e) => setFilters({ ...filters, qcStatus: e.target.value })} className="batch-input"><option value="">Semua status</option>{options?.qcFilterOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
        <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#173b2a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#245b36]">Terapkan</button>
      </form>
      {loading ? <LoadingState label="Memuat katalog batch pangan..." /> : filteredRows.length === 0 ? <EmptyState title="Tidak ada batch yang cocok" description={user.role === "MITRA_PENERIMA" ? "Belum ada stok yang lolos QC dan masih dalam batas konsumsi." : "Ubah filter atau tambahkan batch surplus pangan baru."} action={user.role !== "MITRA_PENERIMA" ? <button onClick={() => { setEditing(null); setFormOpen(true); }} className="rounded-lg bg-[#138a45] px-4 py-2 text-sm font-semibold text-white">Tambah batch</button> : undefined} /> : (
        <div className="overflow-hidden rounded-xl border border-[#dce8dc] bg-white"><div className="flex items-center justify-between border-b border-[#e5eee5] px-5 py-4"><div><h2 className="font-bold text-[#173b2a]">Batch tersedia</h2><p className="mt-0.5 text-xs text-[#617164]">{filteredRows.length} item{user.role === "MITRA_PENERIMA" ? " layak klaim" : " ditemukan"}</p></div><button onClick={() => void loadRows(filters)} className="text-sm font-semibold text-[#138a45] hover:underline">Muat ulang</button></div>
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">{filteredRows.map((batch) => {
            const qc = stateLabel(batch); const expired = BatchKelayakanPolicy.isExpired(batch.batasKonsumsi, clock); const rawan = BatchKelayakanPolicy.isRawanBasi(batch.batasKonsumsi, clock); const critical = batch.stokTersedia <= batch.stokMinimum;
            return <article key={batch.id} className="overflow-hidden rounded-xl border border-[#dce8dc] bg-[#fbfdf9]">
              <div className="flex items-start justify-between gap-3 border-b border-[#e5eee5] bg-[#f3f8f1] p-4"><div><p className="font-mono text-xs font-bold text-[#138a45]">{batch.kodeBatch}</p><h3 className="mt-1 text-lg font-bold text-[#173b2a]">{batch.namaPangan}</h3><p className="mt-1 text-sm text-[#617164]">{batch.kategori?.nama ?? "Kategori pangan"}  |  {batch.donatur?.nama ?? "Donatur"}</p></div>{badge(qc, qc === "LULUS" ? "bg-emerald-100 text-emerald-800" : qc === "GAGAL" ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700")}</div>
              <div className="space-y-3 p-4"><div className="flex items-baseline justify-between"><span className="text-sm text-[#617164]">Stok tersedia</span><strong className="text-xl tabular-nums text-[#173b2a]">{batch.stokTersedia} <span className="text-sm font-medium">{batch.satuan}</span></strong></div><div className="flex flex-wrap gap-2">{expired && badge("Kedaluwarsa", "bg-rose-100 text-rose-800")}{rawan && badge("Rawan Basi (≤ 3 jam)", "bg-amber-100 text-amber-900")}{critical && badge("Stok Kritis", "bg-orange-100 text-orange-900")}{!expired && !rawan && !critical && BatchKelayakanPolicy.isLayakKlaim(batch, clock) && badge("Layak diklaim", "bg-emerald-100 text-emerald-800")}</div><dl className="grid grid-cols-2 gap-3 border-t border-[#e5eee5] pt-3 text-sm"><div><dt className="text-xs text-[#617164]">Batas konsumsi</dt><dd className={`mt-1 font-semibold ${expired ? "text-rose-700" : "text-[#365342]"}`}>{BatchKelayakanPolicy.formatSisaWaktu(batch.batasKonsumsi, clock)}</dd></div><div><dt className="text-xs text-[#617164]">Stok minimum</dt><dd className="mt-1 font-semibold text-[#365342]">{batch.stokMinimum} {batch.satuan}</dd></div><div className="col-span-2"><dt className="text-xs text-[#617164]">Status pemeriksaan</dt><dd className="mt-1 font-medium text-[#365342]">{qc === "LULUS" ? `${batch.hasilQc?.length ?? 4}/4 kriteria lulus` : qc === "GAGAL" ? "Ada kriteria QC gagal" : `${batch.hasilQc?.length ?? 0}/4 kriteria diperiksa`}</dd></div></dl>{user.role === "ADMIN_FOODBANK" && <button onClick={() => setQcBatch(batch)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#bdcfc0] bg-white px-3 py-2 text-sm font-semibold text-[#245b36] hover:bg-[#e9f8df]"><ClipboardCheck className="h-4 w-4" />Periksa QC</button>}{user.role !== "MITRA_PENERIMA" && <div className="flex justify-end gap-2 border-t border-[#e5eee5] pt-3"><button onClick={() => { setEditing(batch); setFormOpen(true); setError(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-[#bdcfc0] bg-white px-3 py-2 text-sm font-semibold text-[#245b36] hover:bg-[#e9f8df]"><Pencil className="h-4 w-4" />Edit</button><button onClick={() => setDeleteTarget(batch)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" />Hapus</button></div>}</div>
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
