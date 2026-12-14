-- AlterTable
ALTER TABLE "BatchPangan" ADD COLUMN     "caraPenyimpanan" TEXT,
ADD COLUMN     "catatanQc" TEXT,
ADD COLUMN     "porsiPerSatuan" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "suhuPenyimpanan" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "KlaimPangan" ADD COLUMN     "batasPengambilan" TIMESTAMP(3),
ADD COLUMN     "diambilPada" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "KlaimPangan_status_batasPengambilan_idx" ON "KlaimPangan"("status", "batasPengambilan");
