"use client";

import { clientContainer } from "@/composition/clientContainer";
import { MasterDataPage } from "@/presentation/features/master/MasterDataPage";
import type { KategoriPangan } from "@/domain/pangan/PanganTypes";

export default function KategoriMasterPage() {
  return <MasterDataPage<KategoriPangan>
    title="Kategori Pangan"
    noun="Kategori"
    fields={[{ key: "kode", label: "Kode kategori" }, { key: "nama", label: "Nama kategori" }, { key: "deskripsi", label: "Deskripsi" }]}
    useCases={clientContainer.master.kategori}
  />;
}
