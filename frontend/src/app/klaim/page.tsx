import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/presentation/components/feedback/LoadingState";
import { KlaimListView } from "@/presentation/features/klaim/KlaimListView";

export const metadata: Metadata = {
  title: "Daftar Klaim — ResQ",
  description: "Cari, saring, urutkan, dan telusuri klaim penyaluran surplus pangan.",
};

export default function KlaimPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat daftar klaim..." />}>
      <KlaimListView />
    </Suspense>
  );
}
