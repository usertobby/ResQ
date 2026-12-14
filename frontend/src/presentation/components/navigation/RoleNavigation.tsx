"use client";

import Image from "next/image";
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

function formatUserProfile(nama: string, role: Role) {
  const match = nama.match(/^(.+?)\s*\((.+)\)$/);
  const displayName = (match?.[1] ?? nama).trim();
  const rawOrg = match?.[2]?.trim() ?? "";
  const roleLabel = ROLE_LABELS[role];
  const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");
  const orgLabel = rawOrg && normalize(rawOrg) !== normalize(roleLabel) ? rawOrg : null;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return { displayName, roleLabel, orgLabel, initials: initials || "U" };
}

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
  const profileMenuRef = useRef<HTMLDetailsElement>(null);
  const mobileMenuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    masterMenuRef.current?.removeAttribute("open");
    profileMenuRef.current?.removeAttribute("open");
    mobileMenuRef.current?.removeAttribute("open");
  }, [pathname]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!masterMenuRef.current?.contains(event.target)) {
        masterMenuRef.current?.removeAttribute("open");
      }
      if (!profileMenuRef.current?.contains(event.target)) {
        profileMenuRef.current?.removeAttribute("open");
      }
      if (!mobileMenuRef.current?.contains(event.target)) {
        mobileMenuRef.current?.removeAttribute("open");
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        masterMenuRef.current?.removeAttribute("open");
        profileMenuRef.current?.removeAttribute("open");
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
        <Link href="/" className="flex shrink-0 items-center gap-1.5" aria-label="ResQ, beranda">
          <Image src="/images/resq-logo-leaf-inverted.svg" alt="" width={40} height={40} />
          <span className="text-xl font-bold leading-tight tracking-[-0.02em] text-[#1bac4b]">
            ResQ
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

            {(() => {
              const profile = formatUserProfile(user.nama, user.role);
              return (
                <details ref={profileMenuRef} className="group relative shrink-0">
                  <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-full border border-[#d9dedb] bg-white py-1 pl-1.5 pr-3 transition-colors hover:border-[#8adaa6] hover:bg-[#f7faf8] [&::-webkit-details-marker]:hidden">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#107333] text-xs font-bold tracking-wide text-white">
                      {profile.initials}
                    </span>
                    <span className="hidden min-w-0 text-left sm:block">
                      <span className="block max-w-40 truncate text-sm font-semibold leading-tight text-[#173b2a]">
                        {profile.displayName}
                      </span>
                      <span className="block max-w-40 truncate text-[11px] font-medium leading-tight text-[#107333]">
                        {profile.roleLabel}
                      </span>
                    </span>
                    <ChevronDown
                      className="h-4 w-4 text-[#53675a] transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl border border-[#d9dedb] bg-white p-3 shadow-lg">
                    <div className="flex items-center gap-3 px-1 pb-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#edf7f0] text-sm font-bold text-[#107333] ring-1 ring-[#bbeaca]">
                        {profile.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#173b2a]">
                          {profile.displayName}
                        </p>
                        <p className="truncate text-xs text-[#53675a]">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 border-y border-[#edf2ed] px-1 py-2.5">
                      <span className="rounded-full bg-[#edf7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#107333]">
                        {profile.roleLabel}
                      </span>
                      {profile.orgLabel ? (
                        <span className="truncate text-xs text-[#53675a]">{profile.orgLabel}</span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        profileMenuRef.current?.removeAttribute("open");
                        void handleLogout();
                      }}
                      className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Keluar
                    </button>
                  </div>
                </details>
              );
            })()}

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
