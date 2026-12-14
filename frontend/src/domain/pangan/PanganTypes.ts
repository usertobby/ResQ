export type HasilKelayakan = "LULUS" | "GAGAL";

export interface Donatur {
  id: number;
  kodeDonatur: string;
  nama: string;
  jenisUsaha: string;
  alamat: string;
  kontak: string;
}

export interface MitraPenerima {
  id: number;
  kodeMitra: string;
  nama: string;
  kota: string;
  jumlahPenerimaManfaat: number;
  kuotaHarianPorsi: number;
}

export interface KategoriPangan {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string;
}

export interface KriteriaKelayakan {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string;
}

export interface HasilCekKelayakanBatch {
  id: number;
  batchId: number;
  kriteriaId: number;
  hasil: HasilKelayakan;
  diperiksaOlehId: number;
  diperiksaPada: string;
  kriteria?: KriteriaKelayakan;
}

export interface BatchPangan {
  id: number;
  kodeBatch: string;
  namaPangan: string;
  donaturId: number;
  kategoriId: number;
  stokAwal: number;
  stokTersedia: number;
  stokMinimum: number;
  satuan: string;
  porsiPerSatuan?: number;
  waktuDiterima: string;
  batasKonsumsi: string;
  suhuPenyimpanan?: number | null;
  caraPenyimpanan?: string | null;
  catatanQc?: string | null;
  donatur?: Donatur;
  kategori?: KategoriPangan;
  hasilQc?: HasilCekKelayakanBatch[];
  qcStatus?: "LULUS" | "GAGAL" | "BELUM";
  isExpired?: boolean;
  isRawanBasi?: boolean;
  isQcLolos?: boolean;
  isLayakKlaim?: boolean;
  qcRevision?: number;
}

export interface QcInput {
  kriteriaId: number;
  hasil: HasilKelayakan;
}

export interface QcSubmission {
  checks: QcInput[];
  suhuPenyimpanan: number;
  caraPenyimpanan: string;
  catatanQc: string;
}

export interface BatchInput {
  kodeBatch: string;
  namaPangan: string;
  donaturId?: number;
  kategoriId: number;
  stokAwal: number;
  stokMinimum: number;
  satuan: string;
  porsiPerSatuan: number;
  waktuDiterima?: string;
  batasKonsumsi: string;
}

export interface BatchFilters {
  search?: string;
  kategoriId?: number;
  donaturId?: number;
  qcStatus?: "LULUS" | "GAGAL" | "BELUM";
}
