import type { Metadata } from "next";
import { DashboardView } from "@/presentation/features/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard Monitoring — ResQ",
  description:
    "Pantau stok layak, distribusi klaim, dan peringatan batch surplus pangan secara otomatis setiap 10 detik.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
