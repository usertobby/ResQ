import Link from "next/link";
import { ArrowRight, CircleAlert, CircleCheck, ClipboardCheck, PackageCheck, Sprout } from "lucide-react";
import { createServerContainer } from "@/composition/serverContainer";
import { getKategoriImage } from "@/presentation/components/kategoriImage";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  { kode: "MKN_MATANG", nama: "Siap santap" },
  { kode: "BAKERY", nama: "Roti & bakery" },
  { kode: "BAHAN_SEGAR", nama: "Sayur & buah" },
  { kode: "MINUMAN", nama: "Minuman & susu" },
] as const;

const STEPS = [
  { title: "Bagikan surplus", description: "Donatur mencatat pangan yang tersedia.", icon: Sprout },
  { title: "Periksa kelayakan", description: "Foodbank memeriksa kelayakan pangan.", icon: ClipboardCheck },
  { title: "Salurkan bersama", description: "Mitra mengajukan klaim dan mengambil pangan.", icon: PackageCheck },
] as const;

export default async function HomePage() {
  const { useCases } = createServerContainer();
  const health = await useCases.getSystemHealth.execute();

  return (
    <div className="space-y-12 pb-4 sm:space-y-16">
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden rounded-2xl bg-[#1bac4b] text-white">
        <img
          src="/images/resq-hero-community.webp"
          alt="Relawan menyiapkan paket pangan untuk dibagikan"
          className="absolute inset-0 -z-20 size-full object-cover object-[65%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#158d3d] via-[#158d3d]/95 to-[#158d3d]/20 max-md:bg-[#107333]/75" />
        <div className="flex min-h-[380px] max-w-2xl flex-col items-start justify-center px-6 py-12 sm:px-10 sm:py-16 lg:px-12">
          <p className="text-sm font-semibold text-[#e5fae9]">Bersama selamatkan pangan</p>
          <h1 id="hero-title" className="mt-3 max-w-xl text-4xl font-bold leading-[1.1] tracking-[-0.035em] sm:text-5xl">
            Pangan yang baik, sampai ke yang membutuhkan.
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-white/90">
            Bagikan surplus, periksa kelayakannya, dan salurkan bersama ResQ.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/batch-pangan" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#107333] transition hover:bg-[#edf7f0]">
              Lihat pangan tersedia <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg border border-white/70 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15">
              Masuk ke ResQ
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="categories-title" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="categories-title" className="text-2xl font-bold tracking-tight text-[#272727] sm:text-3xl">Pangan yang bisa diselamatkan</h2>
            <p className="mt-2 text-sm text-[#53675a]">Ada banyak makanan baik yang bisa dibagikan.</p>
          </div>
          <Link href="/batch-pangan" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#107333] hover:underline">
            Lihat katalog <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
          {CATEGORIES.map((category) => (
            <div key={category.kode} className="flex flex-col items-center gap-3 rounded-xl p-2 text-center">
              <span className="size-28 overflow-hidden rounded-full bg-[#edf7f0] sm:size-32 lg:size-36">
                <img src={getKategoriImage(category.kode)} alt="" className="size-full object-cover" />
              </span>
              <span className="text-sm font-semibold text-[#272727]">{category.nama}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="cara-kerja" aria-labelledby="workflow-title" className="scroll-mt-24 space-y-6">
        <div>
          <h2 id="workflow-title" className="text-2xl font-bold tracking-tight text-[#272727] sm:text-3xl">Dari surplus jadi manfaat</h2>
          <p className="mt-2 text-sm text-[#53675a]">Tiga langkah sederhana untuk berbagi pangan.</p>
        </div>
        <div className="overflow-hidden rounded-2xl bg-[#e9f8df]">
          <img src="/images/resq-sharing-illustration.webp" alt="Donatur, foodbank, dan mitra bekerja sama menyalurkan pangan" className="aspect-[2/1] w-full object-cover sm:aspect-[3/1]" />
          <div className="grid gap-6 p-6 sm:grid-cols-3 sm:p-7">
            {STEPS.map(({ title, description, icon: Icon }, index) => (
              <article key={title} className="flex gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#107333]"><Icon className="size-5" aria-hidden="true" /></span>
                <div>
                  <p className="text-xs font-semibold text-[#107333]">0{index + 1}</p>
                  <h3 className="mt-1 font-bold text-[#272727]">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#4f5854]">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#107333] px-6 py-8 text-white sm:px-9">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Siap berbagi pangan baik?</h2>
          <p className="mt-2 text-sm text-white/85">Mulai kelola dan salurkan pangan bersama ResQ.</p>
        </div>
        <Link href="/login" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#107333] hover:bg-[#edf7f0]">
          Masuk ke ResQ <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <p role="status" className="flex items-center gap-2 text-xs text-[#53675a]">
        {health?.status === "ok" ? <CircleCheck className="size-4 text-[#107333]" aria-hidden="true" /> : <CircleAlert className="size-4 text-[#9a6700]" aria-hidden="true" />}
        {health?.status === "ok" ? "Sistem terhubung" : "Sistem sedang tidak terhubung"}
      </p>
    </div>
  );
}
