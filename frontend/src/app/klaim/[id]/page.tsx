import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KlaimDetailView } from "@/presentation/features/klaim/KlaimDetailView";

export const metadata: Metadata = {
  title: "Detail Klaim — ResQ",
  description: "Detail klaim, kelayakan batch, aksi status, dan riwayat log distribusi.",
};

export default async function KlaimDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const klaimId = Number(id);
  if (!Number.isInteger(klaimId) || klaimId <= 0) notFound();
  return <KlaimDetailView id={klaimId} />;
}
