"use client";

import { clientContainer } from "@/composition/clientContainer";
import { MasterDataPage } from "@/presentation/features/master/MasterDataPage";
import type { Donatur } from "@/domain/pangan/PanganTypes";

export default function DonaturMasterPage() {
  return <MasterDataPage<Donatur>
    title="Donatur"
    noun="Donatur"
    fields={[{ key: "kodeDonatur", label: "Kode donatur" }, { key: "nama", label: "Nama usaha" }, { key: "jenisUsaha", label: "Jenis usaha" }, { key: "alamat", label: "Alamat" }, { key: "kontak", label: "Kontak" }]}
    useCases={clientContainer.master.donatur}
  />;
}
