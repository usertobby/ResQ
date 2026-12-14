"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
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
    ? "rounded-full bg-[#138a45] px-4 py-2 text-sm font-semibold text-white"
    : "rounded-full px-4 py-2 text-sm font-medium text-[#365342] transition-colors hover:bg-[#e9f8df] hover:text-[#173b2a]";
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
    <header className="border-b border-[#dce8dc] bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="ResQ, beranda">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#138a45] text-sm font-extrabold text-white">
            RQ
          </span>
          <span>
            <span className="block text-base font-bold leading-tight text-[#173b2a]">ResQ</span>
            <span className="hidden text-xs text-[#617164] sm:block">
              Penyelamatan surplus pangan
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
                  <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-[#dce8dc] bg-white p-2 shadow-lg">
                    {MASTER_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-lg px-3 py-2 text-sm ${
                          isActivePath(pathname, item.href)
                            ? "bg-[#e9f8df] font-semibold text-[#173b2a]"
                            : "text-[#365342] hover:bg-[#f3f8f1]"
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
              <div className="max-w-[110px] text-right sm:max-w-40">
                <p className="truncate text-xs font-semibold text-[#173b2a] sm:text-sm">{user.nama}</p>
                <p className="truncate text-[10px] text-[#617164] sm:text-xs">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-[#a9c5ae] px-3 py-2 text-sm font-semibold text-[#245b36] transition-colors hover:bg-[#e9f8df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#138a45]"
              >
                Keluar
              </button>
            </div>

            <details ref={mobileMenuRef} className="w-full lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg border border-[#dce8dc] px-4 py-2 text-sm font-semibold text-[#173b2a] [&::-webkit-details-marker]:hidden">
                Menu navigasi <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </summary>
              <nav aria-label="Navigasi utama" className="mt-2 grid gap-1 rounded-xl bg-[#f3f8f1] p-2">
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
                  <div className="mt-2 border-t border-[#dce8dc] pt-2">
                    <p className="px-4 pb-1 text-xs font-bold uppercase tracking-wide text-[#617164]">
                      Master Data
                    </p>
                    {MASTER_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-lg px-4 py-2 text-sm ${
                          isActivePath(pathname, item.href)
                            ? "bg-[#e9f8df] font-semibold text-[#173b2a]"
                            : "text-[#365342] hover:bg-white"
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
          <div className="ml-auto flex items-center gap-3">
            {isLoading ? (
              <span role="status" className="text-sm text-[#617164]">
                Memeriksa sesi...
              </span>
            ) : (
              <Link
                href={pathname === "/login" ? "/" : "/login"}
                className="rounded-full bg-[#138a45] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0f7139] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#138a45]"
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
