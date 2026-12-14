"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { AlertBanner } from "@/presentation/components/feedback/AlertBanner";
import { useAuth } from "@/presentation/providers/AuthProvider";
import type { Role } from "@/domain/auth/AuthTypes";

const PRIMARY_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/klaim", label: "Klaim" },
  { href: "/batch-pangan", label: "Batch Pangan" },
] as const;

const MASTER_LINKS = [
  { href: "/master/kategori", label: "Kategori Pangan" },
  { href: "/master/donatur", label: "Donatur" },
  { href: "/master/mitra", label: "Mitra Penerima" },
] as const;

const ROLE_LABELS: Record<Role, string> = {
  ADMIN_FOODBANK: "Admin Foodbank",
  DONATUR: "Donatur",
  MITRA_PENERIMA: "Mitra Penerima",
};

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function linkClass(active: boolean): string {
  return active
    ? "rounded-full bg-[#107333] px-4 py-2 text-sm font-semibold text-white shadow-xs"
    : "rounded-full px-4 py-2 text-sm font-medium text-[#365342] transition-colors hover:bg-[#edf7f0] hover:text-[#173b2a]";
}

export function RoleNavigation() {
  const { user, isLoading, logout, refreshUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const masterMenuRef = useRef<HTMLDetailsElement>(null);
  const mobileMenuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    masterMenuRef.current?.removeAttribute("open");
    mobileMenuRef.current?.removeAttribute("open");
  }, [pathname]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!masterMenuRef.current?.contains(event.target)) {
        masterMenuRef.current?.removeAttribute("open");
      }
      if (!mobileMenuRef.current?.contains(event.target)) {
        mobileMenuRef.current?.removeAttribute("open");
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        masterMenuRef.current?.removeAttribute("open");
        mobileMenuRef.current?.removeAttribute("open");
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch {
      await refreshUser();
      setLogoutError("Sesi belum berhasil diakhiri. Silakan coba lagi.");
    }
  };

  const homeLabel = pathname === "/login" ? "Beranda" : "Masuk";

  return (
    <header className="sticky top-0 z-30 border-b border-[#d9dedb] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="ResQ, beranda">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1bac4b] text-white shadow-xs">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <path
                d="M19 4C11.5 4 6.5 8.2 6.5 14.5c0 1.9.6 3.5 1.7 4.8 1.3 1.1 2.9 1.7 4.8 1.7 6.3 0 10.5-5 10.5-12.5 0-1.9-.6-3.4-1.5-4.5H19Z"
                fill="currentColor"
                fillOpacity="0.22"
              />
              <path
                d="M19 4C11.5 4 6.5 8.2 6.5 14.5c0 2 .7 3.7 1.8 5M19 4c.9 1.1 1.5 2.6 1.5 4.5 0 7.5-4.2 12.5-10.5 12.5-1.8 0-3.4-.5-4.5-1.5M9.5 16.5c2.5-2.5 5-5 8-7.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span>
            <span className="block text-xl font-bold tracking-[-0.02em] leading-tight text-[#1bac4b]">
              ResQ
            </span>
          </span>
        </Link>

        {user ? (
          <>
            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
              {PRIMARY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={linkClass(isActivePath(pathname, item.href))}
                  aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
              {user.role === "ADMIN_FOODBANK" ? (
                <details ref={masterMenuRef} className="group relative">
                  <summary
                    className={`${linkClass(pathname.startsWith("/master"))} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      Master Data <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </summary>
                  <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-[#d9dedb] bg-white p-2 shadow-lg">
                    {MASTER_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-lg px-3 py-2 text-sm ${
                          isActivePath(pathname, item.href)
                            ? "bg-[#e9f8df] font-semibold text-[#173b2a]"
                            : "text-[#365342] hover:bg-[#edf7f0]"
                        }`}
                        aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                        onClick={() => masterMenuRef.current?.removeAttribute("open")}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </details>
              ) : null}
            </nav>

            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="max-w-[125px] rounded-full bg-[#edf7f0] px-3 py-1.5 text-right sm:max-w-48">
                <p className="truncate text-xs font-semibold text-[#173b2a] sm:text-sm">
                  {user.nama}
                </p>
                <p className="truncate text-[10px] font-medium text-[#107333] sm:text-[11px]">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#cbd3ce] bg-white px-3.5 py-2 text-sm font-semibold text-[#245b36] transition-colors hover:border-[#107333] hover:bg-[#edf7f0]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>

            <details ref={mobileMenuRef} className="w-full lg:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-[#d9dedb] bg-[#f7faf8] px-4 py-2 text-sm font-semibold text-[#173b2a] [&::-webkit-details-marker]:hidden">
                Menu navigasi <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </summary>
              <nav aria-label="Navigasi utama" className="mt-2 grid gap-1 rounded-xl border border-[#d9dedb] bg-[#edf7f0] p-2">
                {PRIMARY_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={linkClass(isActivePath(pathname, item.href))}
                    aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                ))}
                {user.role === "ADMIN_FOODBANK" ? (
                  <div className="mt-2 border-t border-[#d9dedb] pt-2">
                    <p className="px-4 pb-1 text-xs font-bold uppercase tracking-wide text-[#53675a]">
                      Master Data
                    </p>
                    {MASTER_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-lg px-4 py-2 text-sm ${
                          isActivePath(pathname, item.href)
                            ? "bg-white font-semibold text-[#173b2a]"
                            : "text-[#365342] hover:bg-white/80"
                        }`}
                        aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </nav>
            </details>
          </>
        ) : (
          <div className="ml-auto flex items-center gap-3 sm:gap-6">
            {!isLoading ? (
              <nav aria-label="Navigasi utama" className="hidden items-center gap-6 text-sm font-semibold text-[#34393a] md:flex">
                <Link href="/" className="hover:text-[#107333]">Beranda</Link>
                <Link href="/batch-pangan" className="hover:text-[#107333]">Katalog pangan</Link>
                <Link href="/#cara-kerja" className="hover:text-[#107333]">Cara kerja</Link>
              </nav>
            ) : null}
            {isLoading ? (
              <span role="status" className="text-sm text-[#53675a]">
                Memeriksa sesi...
              </span>
            ) : (
              <Link
                href={pathname === "/login" ? "/" : "/login"}
                className={`${pathname === "/login" ? "md:hidden" : ""} inline-flex min-h-10 items-center rounded-full bg-[#107333] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0e5b2b]`}
              >
                {homeLabel}
              </Link>
            )}
          </div>
        )}
      </div>
      {logoutError ? (
        <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:px-8">
          <AlertBanner message={logoutError} />
        </div>
      ) : null}
    </header>
  );
}
