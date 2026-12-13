import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type {
  CreateKlaimData,
  KlaimDetailRecord,
  KlaimListQuery,
  KlaimTransitionCommand,
} from "../../domain/klaim/KlaimPangan";
import {
  KLAIM_TRANSITION_RULES,
  type AksiKlaim,
} from "../../domain/klaim/KlaimStateMachine";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import { JUMLAH_KRITERIA_QC } from "../../domain/pangan/BatchPangan";
import { buildKlaimWhereClause } from "./buildKlaimWhereClause";

const APPROVED_STATUSES = ["DISETUJUI_DISIAPKAN", "DIAMBIL_MITRA"] as const;

const klaimBaseInclude = {
  mitraPenerima: true,
  pemohon: { select: { id: true, nama: true, email: true, role: true } },
  details: {
    include: {
      batch: {
        include: {
          donatur: true,
          kategori: true,
          hasilQc: { include: { kriteria: true }, orderBy: { kriteriaId: "asc" } },
        },
      },
    },
    orderBy: { batchId: "asc" },
  },
} as const satisfies Prisma.KlaimPanganInclude;

const klaimDetailInclude = {
  ...klaimBaseInclude,
  logs: {
    include: { aktor: { select: { id: true, nama: true, role: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  },
} as const satisfies Prisma.KlaimPanganInclude;

function invalidTransition(): AppError {
  return AppError.conflict(
    "Status klaim sudah berubah. Muat ulang data sebelum mencoba lagi.",
    "INVALID_STATUS_TRANSITION",
  );
}

function startOfDay(now: Date): Date {
  const value = new Date(now);
  value.setHours(0, 0, 0, 0);
  return value;
}

function endOfDay(now: Date): Date {
  const value = startOfDay(now);
  value.setDate(value.getDate() + 1);
  return value;
}

export class PrismaKlaimRepository implements IKlaimRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: KlaimListQuery, actor: AuthUser) {
    const where = buildKlaimWhereClause(query, actor);
    const primaryOrder = { [query.sortBy]: query.sortOrder } as Prisma.KlaimPanganOrderByWithRelationInput;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.klaimPangan.findMany({
        where,
        include: klaimBaseInclude,
        orderBy: [primaryOrder, { id: query.sortOrder }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.klaimPangan.count({ where }),
    ]);

    return { items, total };
  }

  findById(id: number): Promise<KlaimDetailRecord | null> {
    return this.prisma.klaimPangan.findUnique({ where: { id }, include: klaimDetailInclude });
  }

  async getUsedQuotaToday(mitraPenerimaId: number, now = new Date()): Promise<number> {
    const agg = await this.prisma.detailKlaimPangan.aggregate({
      _sum: { jumlahPorsi: true },
      where: {
        klaim: {
          mitraPenerimaId,
          status: { in: [...APPROVED_STATUSES] },
          disetujuiPada: { gte: startOfDay(now), lt: endOfDay(now) },
        },
      },
    });
    return agg._sum.jumlahPorsi ?? 0;
  }

  create(data: CreateKlaimData): Promise<KlaimDetailRecord> {
    return this.prisma.$transaction(async (tx) => {
      const mitra = await tx.mitraPenerima.findUnique({
        where: { id: data.mitraPenerimaId },
        select: { id: true },
      });
      if (!mitra) {
        throw AppError.notFound("Mitra penerima tidak ditemukan.", "MITRA_NOT_FOUND");
      }

      const items = [...data.items].sort((a, b) => a.batchId - b.batchId);
      const batches = await tx.batchPangan.findMany({
        where: { id: { in: items.map((item) => item.batchId) } },
        select: { id: true },
      });
      if (batches.length !== items.length) {
        throw AppError.notFound("Salah satu batch pangan tidak ditemukan.", "BATCH_NOT_FOUND");
      }

      const created = await tx.klaimPangan.create({
        data: {
          nomorKlaim: `PENDING-${randomUUID()}`,
          mitraPenerimaId: data.mitraPenerimaId,
          pemohonId: data.pemohonId,
          prioritas: data.prioritas,
          status: "DIAJUKAN",
          catatanKebutuhan: data.catatanKebutuhan,
          details: {
            create: items.map((item) => ({
              batchId: item.batchId,
              jumlahPorsi: item.jumlahPorsi,
              statusVerifikasiItem: "MENUNGGU",
            })),
          },
        },
        select: { id: true, createdAt: true },
      });

      const nomorKlaim = `KLM-${created.createdAt.getFullYear()}-${String(created.id).padStart(4, "0")}`;
      const totalPorsi = items.reduce((sum, item) => sum + item.jumlahPorsi, 0);

      return tx.klaimPangan.update({
        where: { id: created.id },
        data: {
          nomorKlaim,
          logs: {
            create: {
              aktorId: data.pemohonId,
              aksi: "BUAT_KLAIM",
              statusSebelum: null,
              statusSesudah: "DIAJUKAN",
              ringkasanPerubahan: `Klaim ${nomorKlaim} dibuat (${totalPorsi} porsi, prioritas ${data.prioritas}).`,
            },
          },
        },
        include: klaimDetailInclude,
      });
    });
  }

  transition(command: KlaimTransitionCommand): Promise<KlaimDetailRecord> {
    return this.prisma.$transaction(async (tx) => {
      switch (command.aksi) {
        case "SETUJUI_SIAPKAN":
          return this.approve(tx, command);
        case "BATALKAN":
          return this.cancel(tx, command);
        default:
          return this.updateStatus(tx, command);
      }
    });
  }

  private async updateStatus(
    tx: Prisma.TransactionClient,
    command: KlaimTransitionCommand,
  ): Promise<KlaimDetailRecord> {
    const { id, actorId, aksi, fromStatus, alasan } = command;
    const toStatus = KLAIM_TRANSITION_RULES[aksi].to;

    const guard = await tx.klaimPangan.updateMany({
      where: { id, status: fromStatus },
      data: {
        status: toStatus,
        ...(aksi === "TOLAK" ? { alasanPenolakan: alasan } : {}),
      },
    });
    if (guard.count === 0) throw invalidTransition();

    if (aksi === "TOLAK" && fromStatus === "DIVERIFIKASI") {
      await tx.detailKlaimPangan.updateMany({
        where: { klaimId: id },
        data: { statusVerifikasiItem: "TIDAK_LAYAK" },
      });
    }

    const klaim = await tx.klaimPangan.findUniqueOrThrow({
      where: { id },
      select: { nomorKlaim: true },
    });

    const ringkasan: Record<AksiKlaim, string> = {
      MULAI_VERIFIKASI: `Verifikasi klaim ${klaim.nomorKlaim} dimulai.`,
      SETUJUI_SIAPKAN: "",
      TOLAK: `Klaim ${klaim.nomorKlaim} ditolak. Alasan: ${alasan}.`,
      KONFIRMASI_DIAMBIL: `Pengambilan pangan untuk klaim ${klaim.nomorKlaim} dikonfirmasi.`,
      BATALKAN: "",
    };

    await tx.logDistribusiPangan.create({
      data: {
        klaimId: id,
        aktorId: actorId,
        aksi: aksi === "TOLAK" ? "TOLAK_KLAIM" : aksi,
        statusSebelum: fromStatus,
        statusSesudah: toStatus,
        ringkasanPerubahan: ringkasan[aksi],
      },
    });

    return tx.klaimPangan.findUniqueOrThrow({ where: { id }, include: klaimDetailInclude });
  }

  private async approve(
    tx: Prisma.TransactionClient,
    command: KlaimTransitionCommand,
  ): Promise<KlaimDetailRecord> {
    const now = new Date();
    const guard = await tx.klaimPangan.updateMany({
      where: { id: command.id, status: "DIVERIFIKASI" },
      data: { status: "DISETUJUI_DISIAPKAN", disetujuiPada: now },
    });
    if (guard.count === 0) throw invalidTransition();

    const klaim = await tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      select: {
        nomorKlaim: true,
        mitraPenerimaId: true,
        prioritas: true,
        mitraPenerima: { select: { nama: true, kuotaHarianPorsi: true } },
        details: {
          select: { batchId: true, jumlahPorsi: true },
          orderBy: { batchId: "asc" },
        },
      },
    });

    if (klaim.details.length === 0) {
      throw AppError.unprocessable("Klaim tidak memiliki item batch.", "KLAIM_ITEM_EMPTY");
    }

    const batchIds = klaim.details.map((detail) => detail.batchId);
    await tx.$queryRaw`
      SELECT "id" FROM "BatchPangan"
      WHERE "id" IN (${Prisma.join(batchIds)})
      ORDER BY "id" ASC
      FOR UPDATE
    `;

    await tx.$queryRaw`
      SELECT "id" FROM "MitraPenerima" WHERE "id" = ${klaim.mitraPenerimaId} FOR UPDATE
    `;

    const batches = await tx.batchPangan.findMany({
      where: { id: { in: batchIds } },
      select: {
        id: true,
        kodeBatch: true,
        batasKonsumsi: true,
        stokTersedia: true,
        hasilQc: { select: { hasil: true } },
      },
      orderBy: { id: "asc" },
    });
    const batchById = new Map(batches.map((batch) => [batch.id, batch]));

    let totalPorsi = 0;
    for (const detail of klaim.details) {
      const batch = batchById.get(detail.batchId);
      if (!batch) {
        throw AppError.notFound("Batch pangan tidak ditemukan.", "BATCH_NOT_FOUND");
      }
      if (batch.batasKonsumsi.getTime() <= now.getTime()) {
        throw AppError.unprocessable(
          `Batch ${batch.kodeBatch} sudah melewati batas konsumsi.`,
          "BATCH_EXPIRED",
          [{ field: `batch.${batch.id}`, message: "Batas konsumsi sudah lewat" }],
        );
      }
      if (batch.hasilQc.length !== JUMLAH_KRITERIA_QC) {
        throw AppError.unprocessable(
          `Batch ${batch.kodeBatch} belum menyelesaikan 4 kriteria QC.`,
          "BATCH_QC_INCOMPLETE",
          [{ field: `batch.${batch.id}`, message: "Hasil QC belum lengkap" }],
        );
      }
      if (batch.hasilQc.some((item) => item.hasil === "GAGAL")) {
        throw AppError.unprocessable(
          `Batch ${batch.kodeBatch} tidak lolos uji kelayakan.`,
          "BATCH_QC_FAILED",
          [{ field: `batch.${batch.id}`, message: "Ada kriteria QC yang gagal" }],
        );
      }
      if (batch.stokTersedia < detail.jumlahPorsi) {
        throw AppError.unprocessable(
          `Stok batch ${batch.kodeBatch} tidak mencukupi (tersedia ${batch.stokTersedia}, diminta ${detail.jumlahPorsi}).`,
          "INSUFFICIENT_STOCK",
          [{ field: `batch.${batch.id}`, message: "Stok tersedia tidak mencukupi" }],
        );
      }
      totalPorsi += detail.jumlahPorsi;
    }

    const quota = await tx.detailKlaimPangan.aggregate({
      _sum: { jumlahPorsi: true },
      where: {
        klaim: {
          id: { not: command.id },
          mitraPenerimaId: klaim.mitraPenerimaId,
          status: { in: [...APPROVED_STATUSES] },
          disetujuiPada: { gte: startOfDay(now), lt: endOfDay(now) },
        },
      },
    });
    const usedQuota = quota._sum.jumlahPorsi ?? 0;
    const overridesQuota = usedQuota + totalPorsi > klaim.mitraPenerima.kuotaHarianPorsi;
    if (overridesQuota && klaim.prioritas === "REGULER") {
      throw AppError.unprocessable(
        `Kuota harian ${klaim.mitraPenerima.nama} terlampaui (${usedQuota + totalPorsi}/${klaim.mitraPenerima.kuotaHarianPorsi} porsi). Gunakan prioritas DARURAT untuk kebutuhan mendesak.`,
        "QUOTA_EXCEEDED",
        [{ field: "kuotaHarian", message: "Total porsi melebihi kuota harian mitra" }],
      );
    }

    for (const detail of klaim.details) {
      const updated = await tx.batchPangan.updateMany({
        where: { id: detail.batchId, stokTersedia: { gte: detail.jumlahPorsi } },
        data: { stokTersedia: { decrement: detail.jumlahPorsi } },
      });
      if (updated.count === 0) {
        throw AppError.unprocessable(
          "Stok batch berubah saat persetujuan diproses. Silakan coba lagi.",
          "INSUFFICIENT_STOCK",
        );
      }
    }

    await tx.detailKlaimPangan.updateMany({
      where: { klaimId: command.id },
      data: { statusVerifikasiItem: "LAYAK" },
    });

    const overrideNote = overridesQuota ? " [OVERRIDE KUOTA DARURAT]" : "";
    await tx.logDistribusiPangan.create({
      data: {
        klaimId: command.id,
        aktorId: command.actorId,
        aksi: "SETUJUI_SIAPKAN",
        statusSebelum: "DIVERIFIKASI",
        statusSesudah: "DISETUJUI_DISIAPKAN",
        ringkasanPerubahan:
          `Klaim ${klaim.nomorKlaim} disetujui; ${totalPorsi} porsi dipotong dari stok.` +
          `${overrideNote}`,
      },
    });

    return tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      include: klaimDetailInclude,
    });
  }

  private async cancel(
    tx: Prisma.TransactionClient,
    command: KlaimTransitionCommand,
  ): Promise<KlaimDetailRecord> {
    const now = new Date();
    const guard = await tx.klaimPangan.updateMany({
      where: { id: command.id, status: command.fromStatus },
      data: {
        status: "DIBATALKAN",
        ...(command.alasan ? { alasanPenolakan: command.alasan } : {}),
      },
    });
    if (guard.count === 0) throw invalidTransition();

    const klaim = await tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      select: {
        nomorKlaim: true,
        details: {
          select: {
            batchId: true,
            jumlahPorsi: true,
            batch: { select: { kodeBatch: true, batasKonsumsi: true } },
          },
          orderBy: { batchId: "asc" },
        },
      },
    });

    let restockedPorsi = 0;
    const skippedBatches: string[] = [];
    if (command.fromStatus === "DISETUJUI_DISIAPKAN" && klaim.details.length > 0) {
      const batchIds = klaim.details.map((detail) => detail.batchId);
      await tx.$queryRaw`
        SELECT "id" FROM "BatchPangan"
        WHERE "id" IN (${Prisma.join(batchIds)})
        ORDER BY "id" ASC
        FOR UPDATE
      `;

      for (const detail of klaim.details) {
        if (detail.batch.batasKonsumsi.getTime() <= now.getTime()) {
          skippedBatches.push(detail.batch.kodeBatch);
          continue;
        }
        await tx.batchPangan.update({
          where: { id: detail.batchId },
          data: { stokTersedia: { increment: detail.jumlahPorsi } },
        });
        restockedPorsi += detail.jumlahPorsi;
      }
    }

    const skipNote = skippedBatches.length > 0
      ? ` [BATCH LEWAT BATAS KONSUMSI — TIDAK DI-RESTOCK] (${skippedBatches.join(", ")}).`
      : "";
    const restockSummary = command.fromStatus === "DISETUJUI_DISIAPKAN"
      ? `${restockedPorsi} porsi dikembalikan ke stok.${skipNote}`
      : "Pembatalan sebelum persetujuan (tanpa restock).";
    await tx.logDistribusiPangan.create({
      data: {
        klaimId: command.id,
        aktorId: command.actorId,
        aksi: "BATALKAN_KLAIM",
        statusSebelum: command.fromStatus,
        statusSesudah: "DIBATALKAN",
        ringkasanPerubahan:
          `Klaim ${klaim.nomorKlaim} dibatalkan. Alasan: ${command.alasan}. ${restockSummary}`,
      },
    });

    return tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      include: klaimDetailInclude,
    });
  }
}
