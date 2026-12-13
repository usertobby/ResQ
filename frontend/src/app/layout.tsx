import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/presentation/providers/AuthProvider";
import { RoleNavigation } from "@/presentation/components/navigation/RoleNavigation";
// @ts-ignore Next.js processes this global stylesheet import.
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
          <RoleNavigation />
          <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
