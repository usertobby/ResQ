"use client";

import { useEffect, useState, type FormEvent } from "react";
import { clientContainer } from "@/composition/clientContainer";
import { DomainError } from "@/domain/errors/DomainError";
import type { BatchPangan, KriteriaKelayakan, QcInput } from "@/domain/pangan/PanganTypes";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";

interface BatchQcModalProps {
  batch: BatchPangan;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function BatchQcModal({ batch, onClose, onSaved }: BatchQcModalProps) {
  const [criteria, setCriteria] = useState<KriteriaKelayakan[]>([]);
  const [results, setResults] = useState<{ value: string; label: string }[]>([]);
  const [checks, setChecks] = useState<Record<number, "LULUS" | "GAGAL" | "">>({});
  const [suhuPenyimpanan, setSuhuPenyimpanan] = useState(() =>
    batch.suhuPenyimpanan !== null && batch.suhuPenyimpanan !== undefined
      ? String(batch.suhuPenyimpanan)
      : "",
  );
  const [caraPenyimpanan, setCaraPenyimpanan] = useState(() => batch.caraPenyimpanan ?? "");
  const [catatanQc, setCatatanQc] = useState(() => batch.catatanQc ?? "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<DomainError | Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      clientContainer.options.kriteria.execute(),
      clientContainer.options.klaim.execute(),
    ]).then(([kriteria, options]) => {
      if (cancelled) return;
      setCriteria(kriteria);
      setResults(options.hasilQc);
      setChecks(Object.fromEntries(kriteria.map((item) => [
        item.id,
        batch.hasilQc?.find((check) => check.kriteriaId === item.id)?.hasil ?? "",
      ])));
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason : new Error("Opsi pemeriksaan gagal dimuat."));
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [batch]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: QcInput[] = criteria.map((item) => ({
      kriteriaId: item.id,
      hasil: checks[item.id] as "LULUS" | "GAGAL",
    }));
    setSaving(true);
    setError(null);
    try {
      await clientContainer.batch.upsertQc.execute({
        id: batch.id,
        qc: {
          checks: payload,
          suhuPenyimpanan: Number(suhuPenyimpanan),
          caraPenyimpanan: caraPenyimpanan.trim(),
          catatanQc: catatanQc.trim(),
        },
        qcRevision: batch.qcRevision ?? 0,
      });
      await onSaved();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason : new Error("Hasil QC gagal disimpan."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#102619]/45 p-4 sm:items-center" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="qc-modal-title" className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#d9dedb] bg-white p-6 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-wide text-[#107333]">Pemeriksaan kelayakan</p>
        <h2 id="qc-modal-title" className="mt-1 text-xl font-bold text-[#173b2a]">Uji kelayakan pangan</h2>
        <p className="mt-2 text-sm text-[#53675a]">{batch.kodeBatch} · {batch.namaPangan}</p>
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
          Checklist ini adalah pemeriksaan kelayakan operasional saat penerimaan, bukan jaminan keamanan pangan laboratorium atau pengganti standar pihak berwenang.
        </p>
        {error && <div className="mt-4"><AlertBanner message={error.message} code={error instanceof DomainError ? error.code : undefined} details={error instanceof DomainError ? error.details : undefined} /></div>}
        {loading ? <div className="mt-5"><LoadingState label="Memuat kriteria pemeriksaan..." /></div> : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            <div className="grid gap-3 rounded-xl border border-[#d9dedb] bg-[#f7faf8] p-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[#173b2a]">
                Suhu terukur (°C)
                <input
                  type="number"
                  step="0.1"
                  min={-40}
                  max={100}
                  required
                  value={suhuPenyimpanan}
                  onChange={(event) => setSuhuPenyimpanan(event.target.value)}
                  placeholder="Mis. 4.5"
                  className="mt-2 w-full rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-sm text-[#173b2a] outline-none focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15"
                />
              </label>
              <label className="block text-sm font-semibold text-[#173b2a]">
                Cara penyimpanan
                <input
                  type="text"
                  minLength={3}
                  maxLength={200}
                  required
                  value={caraPenyimpanan}
                  onChange={(event) => setCaraPenyimpanan(event.target.value)}
                  placeholder="Mis. Chiller 2–4°C / Wadah tertutup"
                  className="mt-2 w-full rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-sm text-[#173b2a] outline-none focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15"
                />
              </label>
              <label className="block text-sm font-semibold text-[#173b2a] sm:col-span-2">
                Catatan kondisi pangan
                <textarea
                  rows={2}
                  minLength={5}
                  maxLength={500}
                  required
                  value={catatanQc}
                  onChange={(event) => setCatatanQc(event.target.value)}
                  placeholder="Catat kondisi kemasan, tekstur, atau catatan penanganan"
                  className="mt-2 w-full rounded-lg border border-[#cbd3ce] bg-white px-3 py-2 text-sm text-[#173b2a] outline-none focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15"
                />
              </label>
            </div>
            {criteria.map((item) => (
              <label key={item.id} className="block rounded-xl border border-[#d9dedb] bg-[#f7faf8] p-4">
                <span className="font-semibold text-[#173b2a]">{item.nama}</span>
                <span className="mt-1 block text-sm text-[#53675a]">{item.deskripsi}</span>
                <select required value={checks[item.id] ?? ""} onChange={(event) => setChecks((current) => ({ ...current, [item.id]: event.target.value as "LULUS" | "GAGAL" | "" }))} className="mt-3 w-full rounded-lg border border-[#cbd3ce] bg-white px-3 py-2.5 text-sm text-[#173b2a] outline-none focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15">
                  <option value="">Pilih hasil pemeriksaan</option>
                  {results.map((result) => <option key={result.value} value={result.value}>{result.label}</option>)}
                </select>
              </label>
            ))}
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-[#cbd3ce] bg-white px-4 py-2.5 text-sm font-semibold text-[#365342] hover:bg-[#f7faf8]">Batal</button>
              <button disabled={saving || criteria.length !== 4} className="rounded-lg bg-[#107333] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e5b2b] disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Menyimpan hasil..." : "Simpan hasil QC"}</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
