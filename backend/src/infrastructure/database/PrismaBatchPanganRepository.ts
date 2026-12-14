import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import {
  assertBatchDates,
  requiresQcReview,
  type BatchFilters,
  type BatchInput,
  type BatchPangan,
  type QcSubmission,
} from "../../domain/pangan/BatchPangan";
import type { IBatchPanganRepository } from "../../domain/pangan/ports/IBatchPanganRepository";

const batchInclude = {
  donatur: true,
  kategori: true,
  hasilQc: {
    include: { kriteria: true },
    orderBy: { kriteriaId: "asc" },
  },
} as const satisfies Prisma.BatchPanganInclude;

type BatchRow = Omit<BatchPangan, "donatur" | "kategori" | "hasilQc">;

async function lockBatch(tx: Prisma.TransactionClient, id: number) {
  const [batch] = await tx.$queryRaw<BatchRow[]>`
    SELECT "id", "kodeBatch", "namaPangan", "donaturId", "kategoriId", "stokAwal",
      "stokTersedia", "stokMinimum", "satuan", "porsiPerSatuan", "waktuDiterima", "batasKonsumsi",
      "qcRevision", "suhuPenyimpanan", "caraPenyimpanan", "catatanQc"
    FROM "BatchPangan" WHERE "id" = ${id} FOR UPDATE
  `;
  if (!batch) throw AppError.notFound("Batch pangan tidak ditemukan.");
  return batch;
}

async function assertEditable(tx: Prisma.TransactionClient, id: number, actor: AuthUser) {
  const batch = await lockBatch(tx, id);
  if (!actor.ownsDonatur(batch.donaturId)) throw AppError.forbidden();

  const detail = await tx.detailKlaimPangan.findFirst({
    where: { batchId: id },
    select: { id: true },
  });
  if (detail) {
    throw AppError.conflict("Batch sudah digunakan dalam klaim pangan.", "BATCH_IN_USE");
  }
  return batch;
}

export class PrismaBatchPanganRepository implements IBatchPanganRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list({ search, kategoriId, donaturId }: Pick<BatchFilters, "search" | "kategoriId" | "donaturId">) {
    return this.prisma.batchPangan.findMany({
      where: {
        kategoriId,
        donaturId,
        ...(search ? {
          OR: [
            { namaPangan: { contains: search, mode: "insensitive" } },
            { kodeBatch: { contains: search, mode: "insensitive" } },
          ],
        } : {}),
      },
      include: batchInclude,
      orderBy: { id: "asc" },
    });
  }

  findById(id: number) {
    return this.prisma.batchPangan.findUnique({ where: { id }, include: batchInclude });
  }

  create(data: BatchInput) {
    return this.prisma.batchPangan.create({
      data: { ...data, stokTersedia: data.stokAwal },
      include: batchInclude,
    });
  }

  update(id: number, data: BatchInput, actor: AuthUser) {
    return this.prisma.$transaction(async (tx) => {
      const batch = await assertEditable(tx, id, actor);
      const waktuDiterima = data.waktuDiterima ?? batch.waktuDiterima;
      assertBatchDates(data.batasKonsumsi, waktuDiterima);

      const stokTersedia = batch.stokTersedia + (data.stokAwal - batch.stokAwal);
      if (stokTersedia < 0 || stokTersedia > 2147483647) {
        throw AppError.conflict("Perubahan stok awal membuat stok tersedia tidak valid.", "INVALID_STOCK");
      }

      const resetQc = requiresQcReview(batch, { ...data, waktuDiterima });
      if (resetQc) {
        await tx.hasilCekKelayakanBatch.deleteMany({ where: { batchId: id } });
      }
      return tx.batchPangan.update({
        where: { id },
        data: {
          ...data,
          waktuDiterima,
          stokTersedia,
          ...(resetQc
            ? {
                qcRevision: { increment: 1 },
                suhuPenyimpanan: null,
                caraPenyimpanan: null,
                catatanQc: null,
              }
            : {}),
        },
        include: batchInclude,
      });
    });
  }

  async delete(id: number, actor: AuthUser) {
    await this.prisma.$transaction(async (tx) => {
      await assertEditable(tx, id, actor);
      await tx.batchPangan.delete({ where: { id } });
    });
  }

  upsertQc(id: number, qc: QcSubmission, diperiksaOlehId: number, qcRevision: number) {
    return this.prisma.$transaction(async (tx) => {
      const batch = await lockBatch(tx, id);
      if (batch.qcRevision !== qcRevision) {
        throw AppError.conflict(
          "Data batch telah berubah. Muat ulang detail dan periksa kembali.",
          "QC_REVISION_MISMATCH",
        );
      }
      const kriteria = await tx.kriteriaKelayakan.findMany({
        where: { id: { in: qc.checks.map((item) => item.kriteriaId) } },
        select: { id: true },
      });
      if (kriteria.length !== qc.checks.length) {
        throw AppError.notFound("Kriteria kelayakan tidak ditemukan.", "QC_CRITERIA_NOT_FOUND");
      }

      const diperiksaPada = new Date();
      const ordered = [...qc.checks].sort((a, b) => a.kriteriaId - b.kriteriaId);
      for (const item of ordered) {
        const data = { hasil: item.hasil, diperiksaOlehId, diperiksaPada };
        await tx.hasilCekKelayakanBatch.upsert({
          where: { batchId_kriteriaId: { batchId: id, kriteriaId: item.kriteriaId } },
          create: { batchId: id, kriteriaId: item.kriteriaId, ...data },
          update: data,
        });
      }

      return tx.batchPangan.update({
        where: { id },
        data: {
          suhuPenyimpanan: qc.suhuPenyimpanan,
          caraPenyimpanan: qc.caraPenyimpanan,
          catatanQc: qc.catatanQc,
        },
        include: batchInclude,
      });
    });
  }
}
