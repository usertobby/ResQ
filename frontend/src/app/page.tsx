import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, ShieldCheck, UtensilsCrossed } from "lucide-react";
import { createServerContainer } from "@/composition/serverContainer";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { getKategoriImage } from "@/presentation/components/kategoriImage";
import { PrioritasBadge, StatusBadge } from "@/presentation/components/StatusBadge";

export const dynamic = "force-dynamic";

const FOOD_CATEGORIES = [
  {
    kode: "BAKERY",
    nama: "Roti & Bakery",
    deskripsi: "Roti tawar, pastry, kue basah, dan produk panggang.",
  },
  {
    kode: "MKN_MATANG",
    nama: "Makanan Siap Santap",
    deskripsi: "Nasi kotak, lauk matang, dan hidangan prasmanan.",
  },
  {
    kode: "BAHAN_SEGAR",
    nama: "Sayur, Buah & Bahan Segar",
    deskripsi: "Produk hortikultura dan bahan mentah layak olah.",
  },
  {
    kode: "MINUMAN",
    nama: "Minuman & Susu Kemasan",
    deskripsi: "Susu UHT, jus kemasan, dan minuman sehat tertutup rapat.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01 · DONATUR",
    title: "Catat Batch Surplus",
    desc: "Donatur menginput stok surplus, satuan, dan batas konsumsi secara terisolasi per organisasi.",
    icon: UtensilsCrossed,
  },
  {
    step: "02 · ADMIN FOODBANK",
    title: "Uji Kelayakan 4 Kriteria",
    desc: "Admin memeriksa kemasan, aroma, suhu, dan visual secara independen sebelum klaim disetujui.",
    icon: ClipboardCheck,
  },
  {
    step: "03 · MITRA PENERIMA",
    title: "Klaim & Ambil Terkontrol",
    desc: "Mitra mengajukan klaim multi-batch reguler atau darurat sesuai kuota harian dan audit log.",
    icon: ShieldCheck,
  },
] as const;

export default async function HomePage() {
  const { useCases } = createServerContainer();
  const health = await useCases.getSystemHealth.execute();

  return (
    <div className="space-y-10">
      <section
        aria-labelledby="hero-title"
        className="grid overflow-hidden rounded-2xl bg-[#1bac4b] text-white shadow-[var(--shadow-raised)] md:grid-cols-[1.15fr_.85fr]"
      >
        <div className="flex flex-col justify-center px-6 py-9 sm:px-9 sm:py-12 lg:px-11">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-xs">
            <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
            Community Food Bank · ResQ
          </div>
          <h1
            id="hero-title"
            className="mt-4 max-w-xl text-3xl font-bold leading-[1.12] tracking-[-0.03em] sm:text-4xl lg:text-[2.6rem]"
          >
            Surplus pangan terjaga, tersalurkan aman ke penerima.
          </h1>
          <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">
            Koordinasikan batch surplus donatur, uji kelayakan 4 kriteria oleh foodbank, dan
            penyaluran multi-batch ke mitra dengan pemotongan stok atomik.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-[#107333] shadow-xs transition-colors hover:bg-[#edf7f0]"
            >
              Masuk & Mulai Kelola
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              Buka Dashboard
            </Link>
          </div>
        </div>

        <div className="relative hidden min-h-80 overflow-hidden md:block">
          <img
            src="/images/resq-hero-barista.jpg"
            alt="Staf bakery menyiapkan paket surplus pangan untuk disalurkan melalui ResQ"
            className="absolute inset-0 size-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1bac4b] via-[#1bac4b]/25 to-transparent" />
        </div>
      </section>

      <section aria-labelledby="categories-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">
              Pengelompokan stok
            </p>
            <h2
              id="categories-title"
              className="mt-1 text-2xl font-bold tracking-[-0.025em] text-[#173b2a]"
            >
              Kategori Surplus Pangan
            </h2>
          </div>
          <Link
            href="/batch-pangan"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#107333] hover:underline"
          >
            Lihat katalog batch <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FOOD_CATEGORIES.map((category) => (
            <article
              key={category.kode}
              className="group overflow-hidden rounded-2xl border border-[#d9dedb] bg-white p-2.5 shadow-[var(--shadow-card)] transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-[#8adaa6] hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#f0f3f1]">
                <img
                  src={getKategoriImage(category.kode)}
                  alt={category.nama}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="px-2 pb-2 pt-3">
                <p className="font-mono text-[11px] font-bold text-[#107333]">{category.kode}</p>
                <h3 className="mt-0.5 text-base font-bold text-[#173b2a]">{category.nama}</h3>
                <p className="mt-1 text-xs leading-5 text-[#53675a]">{category.deskripsi}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="workflow-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">
              Tiga peran terpisah
            </p>
            <h2
              id="workflow-title"
              className="mt-1 text-2xl font-bold tracking-[-0.025em] text-[#173b2a]"
            >
              Alur Penyaluran Teraudit
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status="DIAJUKAN" />
            <StatusBadge status="DIVERIFIKASI" />
            <StatusBadge status="DISETUJUI_DISIAPKAN" />
            <StatusBadge status="DIAMBIL_MITRA" />
            <PrioritasBadge prioritas="DARURAT" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {WORKFLOW_STEPS.map(({ step, title, desc, icon: Icon }) => (
            <article
              key={step}
              className="rounded-2xl border border-[#ccebd6] bg-[#edf7f0] p-5 text-[#173b2a]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wide text-[#107333]">{step}</span>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-[#107333] shadow-xs">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold tracking-[-0.02em]">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-[#365342]">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#d9dedb] bg-white p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#173b2a]">Status Koneksi Backend API (SSR)</h2>
          <span className="text-xs text-[#53675a]">Cookie & API lintas port localhost</span>
        </div>
        <div className="mt-3">
          {health?.status === "ok" ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#bbeaca] bg-[#edf7f0] p-4 text-sm text-[#173b2a]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#107333]" />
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
    </div>
  );
}
