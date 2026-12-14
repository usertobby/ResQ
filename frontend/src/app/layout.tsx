import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/presentation/providers/AuthProvider";
import { RoleNavigation } from "@/presentation/components/navigation/RoleNavigation";
// @ts-ignore Next.js processes this global stylesheet import.
import "./globals.css";

export const metadata: Metadata = {
  icons: { icon: { url: "/images/resq-logo-leaf-inverted.svg", type: "image/svg+xml", sizes: "any" } },
  title: "ResQ",
  description:
    "Platform Community Food Bank untuk pencatatan surplus pangan, uji kelayakan (QC), dan penyaluran teraudit.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="flex min-h-dvh flex-col antialiased">
        <a href="#main-content" className="skip-link">
          Lewati ke konten utama
        </a>
        <AuthProvider>
          <RoleNavigation />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8"
          >
            {children}
          </main>
          <footer className="border-t border-[#d9dedb] bg-white/80 py-4 text-xs text-[#53675a]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
              <span className="font-semibold text-[#173b2a]">
                ResQ · Community Food Bank
              </span>
              <span>Pangan baik, sampai ke yang membutuhkan.</span>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
