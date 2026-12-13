"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, CircleHelp, ShieldCheck } from "lucide-react";
import type { LoginCredentials } from "@/domain/auth/AuthTypes";
import { DomainError } from "@/domain/errors/DomainError";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { useAuth } from "@/presentation/providers/AuthProvider";

const DEMO_PASSWORD = "password123";

const DEMO_ACCOUNTS = [
  { label: "Admin Foodbank", context: "QC dan operasional", email: "admin@resq.id" },
  { label: "Donatur Bakery", context: "Batch surplus", email: "donatur.bakery@resq.id" },
  { label: "Mitra Panti", context: "Kuota 60 porsi/hari", email: "mitra.panti@resq.id" },
  {
    label: "Mitra Rumah Singgah",
    context: "Kuota 20 porsi/hari",
    email: "mitra.singgah@resq.id",
  },
] as const;

interface LoginFailure {
  message: string;
  code?: string;
  details?: DomainError["details"];
}

export function LoginForm() {
  const { user, isLoading, login } = useAuth();
  const router = useRouter();
  const [credentials, setCredentials] = useState<LoginCredentials>({ email: "", password: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState<LoginFailure | null>(null);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/dashboard");
    }
  }, [isLoading, router, user]);

  const handleChange = (field: keyof LoginCredentials, value: string) => {
    setCredentials((current) => ({ ...current, [field]: value }));
    setFailure(null);
  };

  const handleQuickFill = (email: string) => {
    setCredentials({ email, password: DEMO_PASSWORD });
    setFailure(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFailure(null);
    setIsSubmitting(true);

    try {
      await login(credentials);
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      if (error instanceof DomainError) {
        setFailure({ message: error.message, code: error.code, details: error.details });
      } else {
        setFailure({
          message: error instanceof Error ? error.message : "Login gagal. Silakan coba lagi.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || user) {
    return <LoadingState label={user ? "Membuka dashboard..." : "Memeriksa sesi..."} />;
  }

  return (
    <section className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-[#dce8dc] bg-white shadow-sm md:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
      <div className="px-6 py-8 sm:px-10 sm:py-12">
        <div className="mb-8 max-w-xl">
          <p className="mb-2 text-sm font-bold uppercase tracking-[0.08em] text-[#138a45]">
            Masuk ke ResQ
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#173b2a] sm:text-4xl">
            Lanjutkan penyelamatan pangan
          </h1>
          <p className="mt-3 text-base leading-7 text-[#53675a]">
            Masuk untuk mengelola batch, pemeriksaan kelayakan, dan penyaluran pangan.
          </p>
        </div>

        {failure ? (
          <div className="mb-5">
            <AlertBanner
              message={failure.message}
              code={failure.code}
              details={failure.details}
            />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#243c2d]">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={credentials.email}
              onChange={(event) => handleChange("email", event.target.value)}
              className="w-full rounded-lg border border-[#bdcfc0] bg-white px-4 py-3 text-[#173b2a] outline-none transition focus:border-[#138a45] focus:ring-4 focus:ring-[#138a45]/15 disabled:cursor-not-allowed disabled:bg-[#f3f8f1]"
              placeholder="nama@organisasi.id"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#243c2d]">
              Kata sandi
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={credentials.password}
              onChange={(event) => handleChange("password", event.target.value)}
              className="w-full rounded-lg border border-[#bdcfc0] bg-white px-4 py-3 text-[#173b2a] outline-none transition focus:border-[#138a45] focus:ring-4 focus:ring-[#138a45]/15 disabled:cursor-not-allowed disabled:bg-[#f3f8f1]"
              placeholder="Masukkan kata sandi"
              disabled={isSubmitting}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#138a45] px-5 py-3.5 font-semibold text-white transition-colors hover:bg-[#0f7139] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#138a45] disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:min-w-52"
          >
            {isSubmitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Memproses...
              </>
            ) : (
              <>
                Masuk ke dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 flex items-start gap-2 text-sm leading-6 text-[#617164]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#138a45]" aria-hidden="true" />
          Sesi login tersimpan melalui cookie aman dan tetap aktif setelah halaman dimuat ulang.
        </p>
      </div>

      <aside className="border-t border-[#dce8dc] bg-[#e9f8df] px-6 py-8 sm:px-8 sm:py-10 md:border-l md:border-t-0">
        <div className="mb-6">
          <p className="flex items-center gap-2 text-lg font-bold text-[#173b2a]">
            <CheckCircle2 className="h-5 w-5 text-[#138a45]" aria-hidden="true" />
            Coba akun demo
          </p>
          <p className="mt-2 text-sm leading-6 text-[#53675a]">
            Pilih peran untuk mengisi email dan kata sandi otomatis. Tombol ini tidak langsung
            mengirim form.
          </p>
        </div>

        <div className="grid gap-2.5">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => handleQuickFill(account.email)}
              disabled={isSubmitting}
              className="rounded-xl border border-[#cadfca] bg-white px-4 py-3 text-left transition-colors hover:border-[#138a45] hover:bg-[#f8fcf5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#138a45] disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={`Isi kredensial demo ${account.label}`}
            >
              <span className="block font-semibold text-[#173b2a]">{account.label}</span>
              <span className="mt-0.5 block break-all text-xs text-[#617164]">{account.email}</span>
              <span className="mt-1 block text-xs text-[#53675a]">{account.context}</span>
            </button>
          ))}
        </div>

        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-[#53675a]">
          <CircleHelp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Semua akun demo menggunakan kata sandi <strong>password123</strong>.
        </p>
      </aside>
    </section>
  );
}
