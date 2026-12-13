"use client";

import { clientContainer } from "@/composition/clientContainer";
import { MasterDataPage } from "@/presentation/features/master/MasterDataPage";
import type { MitraPenerima } from "@/domain/pangan/PanganTypes";

export default function MitraMasterPage() {
  return <MasterDataPage<MitraPenerima>
    title="Mitra Penerima"
    noun="Mitra"
    description="Kelola organisasi penerima, jumlah penerima manfaat, dan kuota pengambilan harian."
    fields={[{ key: "kodeMitra", label: "Kode mitra" }, { key: "nama", label: "Nama organisasi" }, { key: "kota", label: "Kota" }, { key: "jumlahPenerimaManfaat", label: "Penerima manfaat", type: "number" }, { key: "kuotaHarianPorsi", label: "Kuota harian (porsi)", type: "number" }]}
    useCases={clientContainer.master.mitra}
  />;
}
