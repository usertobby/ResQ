"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, CircleHelp, Eye, EyeOff, ShieldCheck } from "lucide-react";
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
  const [showPassword, setShowPassword] = useState(false);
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
    <section className="mx-auto grid max-w-6xl overflow-hidden rounded-2xl border border-[#d9dedb] bg-white shadow-[var(--shadow-raised)] lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-[#173b2a] lg:block">
        <img
          src="/images/resq-hero-barista.jpg"
          alt="Staf bakery menata surplus pangan yang masih layak untuk disalurkan"
          className="absolute inset-0 size-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#173b2a] via-[#173b2a]/50 to-[#173b2a]/15" />
        <div className="relative flex h-full flex-col justify-end p-10 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#bbeaca]">
            ResQ · Community Food Bank
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-tight tracking-[-0.03em]">
            Selamatkan pangan layak. Pastikan aman sebelum dibagi.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85">
            Satu sistem operasional teraudit untuk Donatur, Admin Foodbank, dan Mitra Penerima.
          </p>
        </div>
      </aside>

      <div className="px-6 py-8 sm:px-10 sm:py-10">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#107333]">
            Masuk ke ResQ
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.03em] text-[#173b2a] sm:text-3xl">
            Lanjutkan penyelamatan pangan
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#53675a]">
            Masuk untuk mengelola batch surplus, pemeriksaan kelayakan 4 kriteria, dan penyaluran.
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

        <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-[#243c2d]">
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
              className="h-11 w-full rounded-lg border border-[#cbd3ce] bg-white px-4 text-sm text-[#173b2a] outline-none transition focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15 disabled:cursor-not-allowed disabled:bg-[#f0f3f1]"
              placeholder="nama@organisasi.id"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-[#243c2d]">
              Kata sandi
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={credentials.password}
                onChange={(event) => handleChange("password", event.target.value)}
                className="h-11 w-full rounded-lg border border-[#cbd3ce] bg-white pl-4 pr-11 text-sm text-[#173b2a] outline-none transition focus:border-[#107333] focus:ring-4 focus:ring-[#1bac4b]/15 disabled:cursor-not-allowed disabled:bg-[#f0f3f1]"
                placeholder="Masukkan kata sandi"
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-[#53675a] hover:bg-[#edf7f0] hover:text-[#173b2a]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#107333] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0e5b2b] disabled:cursor-wait disabled:opacity-70"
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

        <p className="mt-4 flex items-center gap-2 text-xs leading-5 text-[#53675a]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#107333]" aria-hidden="true" />
          Sesi login tersimpan lewat httpOnly cookie aman di localhost.
        </p>

        <div className="mt-6 rounded-xl border border-[#ccebd6] bg-[#edf7f0] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#173b2a]">
              <CheckCircle2 className="h-4 w-4 text-[#107333]" aria-hidden="true" />
              Quick-Fill Akun Demo
            </p>
            <span className="flex items-center gap-1 text-xs text-[#365342]">
              <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
              Sandi: <strong>{DEMO_PASSWORD}</strong>
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => handleQuickFill(account.email)}
                disabled={isSubmitting}
                className="rounded-xl border border-[#ccebd6] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#107333] hover:bg-[#f7faf8] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={`Isi kredensial demo ${account.label}`}
              >
                <span className="block text-sm font-semibold text-[#173b2a]">{account.label}</span>
                <span className="mt-0.5 block break-all text-xs text-[#53675a]">{account.email}</span>
                <span className="mt-0.5 block text-[11px] text-[#107333]">{account.context}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
