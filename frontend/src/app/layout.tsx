import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/presentation/providers/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResQ — Penyelamatan & Penyaluran Surplus Pangan",
  description:
    "Platform Community Food Bank untuk pencatatan surplus pangan, uji kelayakan (QC), dan penyaluran teraudit.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">
        <AuthProvider>
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
                  RQ
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">ResQ</p>
                  <p className="text-xs text-slate-500">Community Food Rescue</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                Strict Clean Architecture
              </span>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
