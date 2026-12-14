import type { Metadata } from "next";
import { KlaimFormView } from "@/presentation/features/klaim/KlaimFormView";

export const metadata: Metadata = {
  title: "Ajukan Klaim Baru — ResQ",
  description: "Ajukan satu klaim pangan yang memuat beberapa batch sekaligus.",
};

export default function KlaimBaruPage() {
  return <KlaimFormView />;
}
