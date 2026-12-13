export interface KategoriPangan {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string;
}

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

export type KriteriaKelayakan = KategoriPangan;
