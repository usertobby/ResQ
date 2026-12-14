"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { DomainError } from "@/domain/errors/DomainError";
import type { Donatur, KategoriPangan, MitraPenerima } from "@/domain/pangan/PanganTypes";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { EmptyState } from "@/presentation/components/feedback/EmptyState";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { ConfirmDialog } from "@/presentation/components/feedback/ConfirmDialog";
import { useAuth } from "@/presentation/providers/AuthProvider";

type MasterRecord = KategoriPangan | Donatur | MitraPenerima;
type Field = { key: string; label: string; type?: "text" | "number"; required?: boolean };
type MasterUseCases<T extends { id: number }> = {
  list: { execute(): Promise<T[]> };
  create: { execute(input: Omit<T, "id">): Promise<T> };
  update: { execute(input: { id: number; input: Omit<T, "id"> }): Promise<T> };
  delete: { execute(id: number): Promise<void> };
};

interface MasterDataPageProps<T extends MasterRecord> {
  title: string;
  description: string;
  noun: string;
  fields: Field[];
  useCases: MasterUseCases<T>;
}

function emptyForm(fields: Field[]): Record<string, string> {
  return Object.fromEntries(fields.map(({ key }) => [key, ""]));
}

export function MasterDataPage<T extends MasterRecord>({
  title, description, noun, fields, useCases,
}: MasterDataPageProps<T>) {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(() => emptyForm(fields));
  const [error, setError] = useState<DomainError | Error | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await useCases.list.execute());
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Data gagal dimuat."));
    } finally {
      setLoading(false);
    }
  }, [useCases]);

  useEffect(() => {
    if (authLoading || user?.role !== "ADMIN_FOODBANK") return;
    void load();
  }, [authLoading, load, user?.role]);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, router, user]);

  if (authLoading) return <LoadingState label="Memeriksa akses admin..." />;
  if (!user) return <LoadingState label="Mengakhiri sesi..." />;
  if (user?.role !== "ADMIN_FOODBANK") {
    return (
      <section className="mx-auto max-w-2xl py-12">
        <AlertBanner message="Akses ditolak. Halaman master data hanya dapat dikelola Admin Foodbank." code="403" />
      </section>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
    setForm(emptyForm(fields));
    setError(null);
    setNotice(null);
  };

  const openEdit = (row: T) => {
    setEditing(row);
    setFormOpen(true);
    setForm(Object.fromEntries(fields.map(({ key }) => [key, String((row as unknown as Record<string, unknown>)[key] ?? "")])));
    setError(null);
    setNotice(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    const input = Object.fromEntries(fields.map(({ key, type }) => [key, type === "number" ? Number(form[key]) : form[key].trim()])) as Omit<T, "id">;
    try {
      if (editing) await useCases.update.execute({ id: editing.id, input });
      else await useCases.create.execute(input);
      setEditing(null);
      setFormOpen(false);
      setNotice(`${noun} berhasil ${editing ? "diperbarui" : "ditambahkan"}.`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Perubahan gagal disimpan."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setError(null);
    setNotice(null);
    setDeleting(true);
    try {
      await useCases.delete.execute(deleteTarget.id);
      setNotice(noun + " berhasil dihapus.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Data gagal dihapus."));
    } finally {
      setDeleteTarget(null);
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">Administrasi ResQ</p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.03em] text-[#173b2a]">{title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#53675a]">{description}</p>
        </div>
        {!formOpen && (
          <button onClick={openCreate} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#107333] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0e5b2b]">
            <Plus className="h-4 w-4" aria-hidden="true" /> Tambah {noun}
          </button>
        )}
      </header>

      {error && <AlertBanner message={error.message} code={error instanceof DomainError ? error.code : undefined} details={error instanceof DomainError ? error.details : undefined} />}
      {notice && <AlertBanner message={notice} variant="info" />}

      {formOpen && (
        <form onSubmit={submit} className="rounded-2xl border border-[#bbeaca] bg-[#edf7f0] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#173b2a]">{editing ? `Ubah ${noun}` : `Tambah ${noun}`}</h2>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Tutup formulir" className="rounded-lg p-2 text-[#53675a] hover:bg-white"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label key={field.key} className="block text-sm font-semibold text-[#243c2d]">
                {field.label}
                <input type={field.type ?? "text"} min={field.type === "number" ? 1 : undefined} required={field.required !== false} value={form[field.key]} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-[#cbd3ce] bg-white px-3 py-2.5 font-normal text-[#173b2a] outline-none focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15" />
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button disabled={saving} className="min-h-10 rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0e5b2b] disabled:opacity-60">{saving ? "Menyimpan..." : editing ? "Simpan perubahan" : `Simpan ${noun.toLowerCase()}`}</button>
            <button type="button" onClick={() => setFormOpen(false)} className="min-h-10 rounded-lg border border-[#cbd3ce] bg-white px-4 py-2 text-sm font-semibold text-[#365342] hover:bg-[#f7faf8]">Batal</button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-[#e3e8e5] px-5 py-4">
          <div><h2 className="font-bold text-[#173b2a]">Daftar {title}</h2><p className="mt-0.5 text-xs text-[#53675a]">{rows.length} data terdaftar</p></div>
          <button type="button" onClick={() => void load()} className="text-sm font-semibold text-[#107333] hover:underline">Muat ulang</button>
        </div>
        {loading ? <div className="p-4"><LoadingState label={`Memuat ${title.toLowerCase()}...`} /></div> : rows.length === 0 ? (
          <div className="p-5"><EmptyState title={`Belum ada ${title.toLowerCase()}`} description="Tambahkan data agar dapat digunakan dalam operasional ResQ." action={<button onClick={openCreate} className="rounded-lg bg-[#107333] px-4 py-2 text-sm font-semibold text-white">Tambah {noun}</button>} /></div>
        ) : (
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#edf7f0] text-xs uppercase tracking-wide text-[#365342]"><tr>{fields.map((field) => <th key={field.key} className="px-5 py-3 font-bold">{field.label}</th>)}<th className="px-5 py-3 text-right">Aksi</th></tr></thead>
            <tbody className="divide-y divide-[#edf2ed]">{rows.map((row) => <tr key={row.id} className="hover:bg-[#f7faf8]">{fields.map((field) => <td key={field.key} className="px-5 py-4 text-[#365342]">{String((row as unknown as Record<string, unknown>)[field.key] ?? "-")}</td>)}<td className="px-5 py-4"><div className="flex justify-end gap-2"><button onClick={() => openEdit(row)} aria-label={`Ubah ${noun}`} className="rounded-lg border border-[#d9dedb] p-2 text-[#245b36] hover:bg-[#edf7f0]"><Pencil className="h-4 w-4" /></button><button onClick={() => setDeleteTarget(row)} aria-label={`Hapus ${noun}`} className="rounded-lg border border-rose-200 p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody>
          </table></div>
        )}
      </div>
      {deleteTarget && <ConfirmDialog title={"Hapus " + noun.toLowerCase() + "?"} description={"Data " + String((deleteTarget as unknown as Record<string, unknown>).nama ?? noun) + " akan dihapus. Jika masih digunakan transaksi, sistem akan menolak penghapusan."} isLoading={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void remove()} />}
    </section>
  );
}
