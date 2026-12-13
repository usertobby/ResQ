import { PRIORITAS_KLAIM, STATUS_KLAIM } from "../../domain/klaim/KlaimStateMachine";
import type { KriteriaKelayakan } from "../../domain/master/MasterData";
import { HASIL_QC, QC_STATUS, SATUAN_PANGAN } from "../../domain/pangan/BatchPangan";
import type { IKriteriaKelayakanRepository } from "../../domain/pangan/ports/IKriteriaKelayakanRepository";
import type { IUseCase } from "../common/IUseCase";

const statusLabels: Record<(typeof STATUS_KLAIM)[number], string> = {
  DIAJUKAN: "Diajukan",
  DIVERIFIKASI: "Diverifikasi",
  DISETUJUI_DISIAPKAN: "Disetujui dan disiapkan",
  DIAMBIL_MITRA: "Diambil mitra",
  DITOLAK: "Ditolak",
  DIBATALKAN: "Dibatalkan",
};

interface Option {
  value: string;
  label: string;
}

const qcLabels: Record<(typeof QC_STATUS)[number], string> = {
  LULUS: "Lulus",
  GAGAL: "Gagal",
  BELUM: "Belum diperiksa",
};

export interface KlaimOptions {
  status: Option[];
  prioritas: Option[];
  hasilQc: Option[];
  qcFilterOptions: Option[];
  satuan: Option[];
  sortOptions: Option[];
}

export class GetKlaimOptionsUseCase implements IUseCase<void, KlaimOptions> {
  async execute(): Promise<KlaimOptions> {
    return {
      status: STATUS_KLAIM.map((value) => ({ value, label: statusLabels[value] })),
      prioritas: PRIORITAS_KLAIM.map((value) => ({
        value,
        label: value === "REGULER" ? "Reguler" : "Darurat",
      })),
      hasilQc: HASIL_QC.map((value) => ({ value, label: qcLabels[value] })),
      qcFilterOptions: QC_STATUS.map((value) => ({ value, label: qcLabels[value] })),
      satuan: SATUAN_PANGAN.map((value) => ({ value, label: value })),
      sortOptions: [
        { value: "createdAt", label: "Tanggal pengajuan" },
        { value: "nomorKlaim", label: "Nomor klaim" },
        { value: "status", label: "Status klaim" },
        { value: "prioritas", label: "Prioritas klaim" },
      ],
    };
  }
}

export class ListKriteriaKelayakanUseCase implements IUseCase<void, KriteriaKelayakan[]> {
  constructor(private readonly repository: IKriteriaKelayakanRepository) {}

  execute(): Promise<KriteriaKelayakan[]> {
    return this.repository.list();
  }
}
