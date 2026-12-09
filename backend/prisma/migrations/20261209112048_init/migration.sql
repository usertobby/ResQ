-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN_FOODBANK', 'DONATUR', 'MITRA_PENERIMA');

-- CreateEnum
CREATE TYPE "HasilKelayakan" AS ENUM ('LULUS', 'GAGAL');

-- CreateEnum
CREATE TYPE "PrioritasKlaim" AS ENUM ('REGULER', 'DARURAT');

-- CreateEnum
CREATE TYPE "StatusKlaim" AS ENUM ('DIAJUKAN', 'DIVERIFIKASI', 'DISETUJUI_DISIAPKAN', 'DIAMBIL_MITRA', 'DITOLAK', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "StatusVerifikasiItem" AS ENUM ('MENUNGGU', 'LAYAK', 'TIDAK_LAYAK');

-- CreateTable
CREATE TABLE "Donatur" (
    "id" SERIAL NOT NULL,
    "kodeDonatur" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jenisUsaha" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "kontak" TEXT NOT NULL,

    CONSTRAINT "Donatur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MitraPenerima" (
    "id" SERIAL NOT NULL,
    "kodeMitra" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kota" TEXT NOT NULL,
    "jumlahPenerimaManfaat" INTEGER NOT NULL,
    "kuotaHarianPorsi" INTEGER NOT NULL,

    CONSTRAINT "MitraPenerima_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "donaturId" INTEGER,
    "mitraPenerimaId" INTEGER,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KategoriPangan" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,

    CONSTRAINT "KategoriPangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchPangan" (
    "id" SERIAL NOT NULL,
    "kodeBatch" TEXT NOT NULL,
    "namaPangan" TEXT NOT NULL,
    "donaturId" INTEGER NOT NULL,
    "kategoriId" INTEGER NOT NULL,
    "stokAwal" INTEGER NOT NULL,
    "stokTersedia" INTEGER NOT NULL,
    "stokMinimum" INTEGER NOT NULL,
    "satuan" TEXT NOT NULL,
    "waktuDiterima" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "batasKonsumsi" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BatchPangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KriteriaKelayakan" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,

    CONSTRAINT "KriteriaKelayakan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HasilCekKelayakanBatch" (
    "id" SERIAL NOT NULL,
    "batchId" INTEGER NOT NULL,
    "kriteriaId" INTEGER NOT NULL,
    "hasil" "HasilKelayakan" NOT NULL,
    "diperiksaOlehId" INTEGER NOT NULL,
    "diperiksaPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HasilCekKelayakanBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KlaimPangan" (
    "id" SERIAL NOT NULL,
    "nomorKlaim" TEXT NOT NULL,
    "mitraPenerimaId" INTEGER NOT NULL,
    "pemohonId" INTEGER NOT NULL,
    "prioritas" "PrioritasKlaim" NOT NULL DEFAULT 'REGULER',
    "status" "StatusKlaim" NOT NULL DEFAULT 'DIAJUKAN',
    "catatanKebutuhan" TEXT,
    "alasanPenolakan" TEXT,
    "disetujuiPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KlaimPangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetailKlaimPangan" (
    "id" SERIAL NOT NULL,
    "klaimId" INTEGER NOT NULL,
    "batchId" INTEGER NOT NULL,
    "jumlahPorsi" INTEGER NOT NULL,
    "statusVerifikasiItem" "StatusVerifikasiItem" NOT NULL DEFAULT 'MENUNGGU',

    CONSTRAINT "DetailKlaimPangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogDistribusiPangan" (
    "id" SERIAL NOT NULL,
    "klaimId" INTEGER NOT NULL,
    "aktorId" INTEGER NOT NULL,
    "aksi" TEXT NOT NULL,
    "statusSebelum" "StatusKlaim",
    "statusSesudah" "StatusKlaim" NOT NULL,
    "ringkasanPerubahan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogDistribusiPangan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Donatur_kodeDonatur_key" ON "Donatur"("kodeDonatur");

-- CreateIndex
CREATE UNIQUE INDEX "MitraPenerima_kodeMitra_key" ON "MitraPenerima"("kodeMitra");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_donaturId_idx" ON "User"("donaturId");

-- CreateIndex
CREATE INDEX "User_mitraPenerimaId_idx" ON "User"("mitraPenerimaId");

-- CreateIndex
CREATE UNIQUE INDEX "KategoriPangan_kode_key" ON "KategoriPangan"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "BatchPangan_kodeBatch_key" ON "BatchPangan"("kodeBatch");

-- CreateIndex
CREATE INDEX "BatchPangan_donaturId_idx" ON "BatchPangan"("donaturId");

-- CreateIndex
CREATE INDEX "BatchPangan_kategoriId_idx" ON "BatchPangan"("kategoriId");

-- CreateIndex
CREATE INDEX "BatchPangan_batasKonsumsi_idx" ON "BatchPangan"("batasKonsumsi");

-- CreateIndex
CREATE INDEX "BatchPangan_stokTersedia_idx" ON "BatchPangan"("stokTersedia");

-- CreateIndex
CREATE UNIQUE INDEX "KriteriaKelayakan_kode_key" ON "KriteriaKelayakan"("kode");

-- CreateIndex
CREATE INDEX "HasilCekKelayakanBatch_batchId_idx" ON "HasilCekKelayakanBatch"("batchId");

-- CreateIndex
CREATE INDEX "HasilCekKelayakanBatch_kriteriaId_idx" ON "HasilCekKelayakanBatch"("kriteriaId");

-- CreateIndex
CREATE UNIQUE INDEX "HasilCekKelayakanBatch_batchId_kriteriaId_key" ON "HasilCekKelayakanBatch"("batchId", "kriteriaId");

-- CreateIndex
CREATE UNIQUE INDEX "KlaimPangan_nomorKlaim_key" ON "KlaimPangan"("nomorKlaim");

-- CreateIndex
CREATE INDEX "KlaimPangan_status_idx" ON "KlaimPangan"("status");

-- CreateIndex
CREATE INDEX "KlaimPangan_prioritas_idx" ON "KlaimPangan"("prioritas");

-- CreateIndex
CREATE INDEX "KlaimPangan_mitraPenerimaId_idx" ON "KlaimPangan"("mitraPenerimaId");

-- CreateIndex
CREATE INDEX "KlaimPangan_createdAt_idx" ON "KlaimPangan"("createdAt");

-- CreateIndex
CREATE INDEX "KlaimPangan_disetujuiPada_idx" ON "KlaimPangan"("disetujuiPada");

-- CreateIndex
CREATE INDEX "DetailKlaimPangan_klaimId_idx" ON "DetailKlaimPangan"("klaimId");

-- CreateIndex
CREATE INDEX "DetailKlaimPangan_batchId_idx" ON "DetailKlaimPangan"("batchId");

-- CreateIndex
CREATE UNIQUE INDEX "DetailKlaimPangan_klaimId_batchId_key" ON "DetailKlaimPangan"("klaimId", "batchId");

-- CreateIndex
CREATE INDEX "LogDistribusiPangan_klaimId_idx" ON "LogDistribusiPangan"("klaimId");

-- CreateIndex
CREATE INDEX "LogDistribusiPangan_aktorId_idx" ON "LogDistribusiPangan"("aktorId");

-- CreateIndex
CREATE INDEX "LogDistribusiPangan_createdAt_idx" ON "LogDistribusiPangan"("createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_donaturId_fkey" FOREIGN KEY ("donaturId") REFERENCES "Donatur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_mitraPenerimaId_fkey" FOREIGN KEY ("mitraPenerimaId") REFERENCES "MitraPenerima"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPangan" ADD CONSTRAINT "BatchPangan_donaturId_fkey" FOREIGN KEY ("donaturId") REFERENCES "Donatur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchPangan" ADD CONSTRAINT "BatchPangan_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "KategoriPangan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HasilCekKelayakanBatch" ADD CONSTRAINT "HasilCekKelayakanBatch_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "BatchPangan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HasilCekKelayakanBatch" ADD CONSTRAINT "HasilCekKelayakanBatch_kriteriaId_fkey" FOREIGN KEY ("kriteriaId") REFERENCES "KriteriaKelayakan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HasilCekKelayakanBatch" ADD CONSTRAINT "HasilCekKelayakanBatch_diperiksaOlehId_fkey" FOREIGN KEY ("diperiksaOlehId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KlaimPangan" ADD CONSTRAINT "KlaimPangan_mitraPenerimaId_fkey" FOREIGN KEY ("mitraPenerimaId") REFERENCES "MitraPenerima"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KlaimPangan" ADD CONSTRAINT "KlaimPangan_pemohonId_fkey" FOREIGN KEY ("pemohonId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailKlaimPangan" ADD CONSTRAINT "DetailKlaimPangan_klaimId_fkey" FOREIGN KEY ("klaimId") REFERENCES "KlaimPangan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailKlaimPangan" ADD CONSTRAINT "DetailKlaimPangan_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "BatchPangan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogDistribusiPangan" ADD CONSTRAINT "LogDistribusiPangan_klaimId_fkey" FOREIGN KEY ("klaimId") REFERENCES "KlaimPangan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogDistribusiPangan" ADD CONSTRAINT "LogDistribusiPangan_aktorId_fkey" FOREIGN KEY ("aktorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
