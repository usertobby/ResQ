import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type {
  CreateKlaimData,
  KlaimDetailRecord,
  KlaimListQuery,
  KlaimTransitionCommand,
  ReleaseOverdueResult,
} from "../../domain/klaim/KlaimPangan";
import {
  DEFAULT_PICKUP_WINDOW_MS,
  KLAIM_TRANSITION_RULES,
  type AksiKlaim,
  type StatusKlaim,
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

type EligibleBatchRow = {
  id: number;
  kodeBatch: string;
  porsiPerSatuan: number;
  batasKonsumsi: Date;
  stokTersedia: number;
  hasilQc: Array<{ hasil: string }>;
};

function validateClaimBatches(
  details: Array<{ batchId: number; jumlahPorsi: number }>,
  batchById: Map<number, EligibleBatchRow>,
  now: Date,
  checkStock: boolean,
): { totalPorsi: number; earliestExpiry: Date } {
  let totalPorsi = 0;
  let earliestExpiry: Date | null = null;

  for (const detail of details) {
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
    if (checkStock && batch.stokTersedia < detail.jumlahPorsi) {
      throw AppError.unprocessable(
        `Stok batch ${batch.kodeBatch} tidak mencukupi (tersedia ${batch.stokTersedia}, diminta ${detail.jumlahPorsi}).`,
        "INSUFFICIENT_STOCK",
        [{ field: `batch.${batch.id}`, message: "Stok tersedia tidak mencukupi" }],
      );
    }
    totalPorsi += detail.jumlahPorsi * batch.porsiPerSatuan;
    if (!earliestExpiry || batch.batasKonsumsi.getTime() < earliestExpiry.getTime()) {
      earliestExpiry = batch.batasKonsumsi;
    }
  }

  return { totalPorsi, earliestExpiry: earliestExpiry! };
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
    const details = await this.prisma.detailKlaimPangan.findMany({
      where: {
        klaim: {
          mitraPenerimaId,
          status: { in: [...APPROVED_STATUSES] },
          disetujuiPada: { gte: startOfDay(now), lt: endOfDay(now) },
        },
      },
      select: {
        jumlahPorsi: true,
        batch: { select: { porsiPerSatuan: true } },
      },
    });
    return details.reduce((sum, item) => sum + item.jumlahPorsi * item.batch.porsiPerSatuan, 0);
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
        select: { id: true, porsiPerSatuan: true },
      });
      if (batches.length !== items.length) {
        throw AppError.notFound("Salah satu batch pangan tidak ditemukan.", "BATCH_NOT_FOUND");
      }
      const factorById = new Map(batches.map((b) => [b.id, b.porsiPerSatuan]));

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
      const totalSetaraPorsi = items.reduce(
        (sum, item) => sum + item.jumlahPorsi * (factorById.get(item.batchId) ?? 1),
        0,
      );
      const catatanSuffix = data.catatanKebutuhan ? ` Catatan: ${data.catatanKebutuhan}.` : "";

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
              ringkasanPerubahan: `Klaim ${nomorKlaim} dibuat (${totalSetaraPorsi} porsi setara, prioritas ${data.prioritas}).${catatanSuffix}`,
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
        case "KONFIRMASI_DIAMBIL":
          return this.confirmPickup(tx, command);
        case "BATALKAN":
          return this.cancel(tx, command);
        default:
          return this.updateStatus(tx, command);
      }
    });
  }

  releaseOverduePickups(actorId?: number): Promise<ReleaseOverdueResult> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const overdue = await tx.klaimPangan.findMany({
        where: {
          status: "DISETUJUI_DISIAPKAN",
          batasPengambilan: { lte: now },
        },
        select: { id: true },
        orderBy: { id: "asc" },
      });
      if (overdue.length === 0) {
        return { releasedCount: 0, restockedPorsi: 0, skippedBatches: [], releasedClaimNumbers: [] };
      }

      const resolvedActorId = actorId ?? (
        await tx.user.findFirst({
          where: { role: "ADMIN_FOODBANK" },
          orderBy: { id: "asc" },
          select: { id: true },
        })
      )?.id;
      if (!resolvedActorId) {
        return { releasedCount: 0, restockedPorsi: 0, skippedBatches: [], releasedClaimNumbers: [] };
      }

      let restockedPorsi = 0;
      const skippedBatches = new Set<string>();
      const releasedClaimNumbers: string[] = [];

      for (const item of overdue) {
        const released = await this.cancelPreparedInTx(tx, {
          id: item.id,
          actorId: resolvedActorId,
          fromStatus: "DISETUJUI_DISIAPKAN",
          aksiLog: "AUTO_RELEASE_NOSHOW",
          alasan:
            "[NO-SHOW / LEWAT TENGGAT PENGAMBILAN] Klaim tidak diambil sebelum batas waktu pengambilan; stok layak dilepas otomatis.",
          now,
          ignoreIfTransitioned: true,
        });
        if (released) {
          releasedClaimNumbers.push(released.nomorKlaim);
          restockedPorsi += released.restockedPorsi;
          for (const code of released.skippedBatches) skippedBatches.add(code);
        }
      }

      return {
        releasedCount: releasedClaimNumbers.length,
        restockedPorsi,
        skippedBatches: [...skippedBatches],
        releasedClaimNumbers,
      };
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
        catatanKebutuhan: true,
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
        porsiPerSatuan: true,
        batasKonsumsi: true,
        stokTersedia: true,
        hasilQc: { select: { hasil: true } },
      },
      orderBy: { id: "asc" },
    });
    const batchById = new Map(batches.map((batch) => [batch.id, batch]));
    const { totalPorsi, earliestExpiry } = validateClaimBatches(klaim.details, batchById, now, true);

    const batasPengambilan = new Date(
      Math.min(now.getTime() + DEFAULT_PICKUP_WINDOW_MS, earliestExpiry.getTime()),
    );
    await tx.klaimPangan.update({
      where: { id: command.id },
      data: { batasPengambilan },
    });

    const quotaDetails = await tx.detailKlaimPangan.findMany({
      where: {
        klaim: {
          id: { not: command.id },
          mitraPenerimaId: klaim.mitraPenerimaId,
          status: { in: [...APPROVED_STATUSES] },
          disetujuiPada: { gte: startOfDay(now), lt: endOfDay(now) },
        },
      },
      select: {
        jumlahPorsi: true,
        batch: { select: { porsiPerSatuan: true } },
      },
    });
    const usedQuota = quotaDetails.reduce(
      (sum, item) => sum + item.jumlahPorsi * item.batch.porsiPerSatuan,
      0,
    );
    const overridesQuota = usedQuota + totalPorsi > klaim.mitraPenerima.kuotaHarianPorsi;
    if (overridesQuota && klaim.prioritas === "REGULER") {
      throw AppError.unprocessable(
        `Kuota harian ${klaim.mitraPenerima.nama} terlampaui (${usedQuota + totalPorsi}/${klaim.mitraPenerima.kuotaHarianPorsi} porsi setara). Gunakan prioritas DARURAT untuk kebutuhan mendesak.`,
        "QUOTA_EXCEEDED",
        [{ field: "kuotaHarian", message: "Total porsi setara melebihi kuota harian mitra" }],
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

    const overrideNote = overridesQuota
      ? ` Alasan darurat: ${klaim.catatanKebutuhan ?? "-"}. [OVERRIDE KUOTA DARURAT]`
      : "";
    await tx.logDistribusiPangan.create({
      data: {
        klaimId: command.id,
        aktorId: command.actorId,
        aksi: "SETUJUI_SIAPKAN",
        statusSebelum: "DIVERIFIKASI",
        statusSesudah: "DISETUJUI_DISIAPKAN",
        ringkasanPerubahan:
          `Klaim ${klaim.nomorKlaim} disetujui; ${totalPorsi} porsi setara dipotong dari stok (tenggat ambil ${batasPengambilan.toISOString()}).` +
          `${overrideNote}`,
      },
    });

    return tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      include: klaimDetailInclude,
    });
  }

  private async confirmPickup(
    tx: Prisma.TransactionClient,
    command: KlaimTransitionCommand,
  ): Promise<KlaimDetailRecord> {
    const now = new Date();
    const guard = await tx.klaimPangan.updateMany({
      where: { id: command.id, status: "DISETUJUI_DISIAPKAN" },
      data: { status: "DIAMBIL_MITRA", diambilPada: now },
    });
    if (guard.count === 0) throw invalidTransition();

    const klaim = await tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      select: {
        nomorKlaim: true,
        batasPengambilan: true,
        details: {
          select: { batchId: true, jumlahPorsi: true },
          orderBy: { batchId: "asc" },
        },
      },
    });

    if (klaim.batasPengambilan && klaim.batasPengambilan.getTime() <= now.getTime()) {
      throw AppError.unprocessable(
        `Tenggat pengambilan klaim ${klaim.nomorKlaim} sudah terlewati. Batalkan atau lepaskan stok terlebih dahulu.`,
        "PICKUP_DEADLINE_EXCEEDED",
        [{ field: "batasPengambilan", message: "Melewati batas waktu pengambilan" }],
      );
    }

    if (klaim.details.length > 0) {
      const batchIds = klaim.details.map((detail) => detail.batchId);
      await tx.$queryRaw`
        SELECT "id" FROM "BatchPangan"
        WHERE "id" IN (${Prisma.join(batchIds)})
        ORDER BY "id" ASC
        FOR UPDATE
      `;
      const batches = await tx.batchPangan.findMany({
        where: { id: { in: batchIds } },
        select: {
          id: true,
          kodeBatch: true,
          porsiPerSatuan: true,
          batasKonsumsi: true,
          stokTersedia: true,
          hasilQc: { select: { hasil: true } },
        },
        orderBy: { id: "asc" },
      });
      validateClaimBatches(
        klaim.details,
        new Map(batches.map((batch) => [batch.id, batch])),
        now,
        false,
      );
    }

    await tx.logDistribusiPangan.create({
      data: {
        klaimId: command.id,
        aktorId: command.actorId,
        aksi: "KONFIRMASI_DIAMBIL",
        statusSebelum: "DISETUJUI_DISIAPKAN",
        statusSesudah: "DIAMBIL_MITRA",
        ringkasanPerubahan: `Pengambilan pangan untuk klaim ${klaim.nomorKlaim} dikonfirmasi setelah pemeriksaan ulang batas konsumsi & kelayakan.`,
      },
    });

    return tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      include: klaimDetailInclude,
    });
  }

  private async cancelPreparedInTx(
    tx: Prisma.TransactionClient,
    params: {
      id: number;
      actorId: number;
      fromStatus: StatusKlaim;
      aksiLog: string;
      alasan: string;
      now: Date;
      ignoreIfTransitioned?: boolean;
    },
  ): Promise<{ nomorKlaim: string; restockedPorsi: number; skippedBatches: string[] } | null> {
    const guard = await tx.klaimPangan.updateMany({
      where: { id: params.id, status: params.fromStatus },
      data: {
        status: "DIBATALKAN",
        alasanPenolakan: params.alasan,
      },
    });
    if (guard.count === 0) {
      if (params.ignoreIfTransitioned) return null;
      throw invalidTransition();
    }

    const klaim = await tx.klaimPangan.findUniqueOrThrow({
      where: { id: params.id },
      select: {
        nomorKlaim: true,
        details: {
          select: {
            batchId: true,
            jumlahPorsi: true,
            batch: { select: { kodeBatch: true, batasKonsumsi: true, porsiPerSatuan: true } },
          },
          orderBy: { batchId: "asc" },
        },
      },
    });

    let restockedPorsi = 0;
    const skippedBatches: string[] = [];
    if (params.fromStatus === "DISETUJUI_DISIAPKAN" && klaim.details.length > 0) {
      const batchIds = klaim.details.map((detail) => detail.batchId);
      await tx.$queryRaw`
        SELECT "id" FROM "BatchPangan"
        WHERE "id" IN (${Prisma.join(batchIds)})
        ORDER BY "id" ASC
        FOR UPDATE
      `;

      for (const detail of klaim.details) {
        if (detail.batch.batasKonsumsi.getTime() <= params.now.getTime()) {
          skippedBatches.push(detail.batch.kodeBatch);
          continue;
        }
        await tx.batchPangan.update({
          where: { id: detail.batchId },
          data: { stokTersedia: { increment: detail.jumlahPorsi } },
        });
        restockedPorsi += detail.jumlahPorsi * detail.batch.porsiPerSatuan;
      }
    }

    const skipNote = skippedBatches.length > 0
      ? ` [BATCH LEWAT BATAS KONSUMSI — TIDAK DI-RESTOCK] (${skippedBatches.join(", ")}).`
      : "";
    const restockSummary = params.fromStatus === "DISETUJUI_DISIAPKAN"
      ? `${restockedPorsi} porsi setara dikembalikan ke stok.${skipNote}`
      : "Pembatalan sebelum persetujuan (tanpa restock).";

    await tx.logDistribusiPangan.create({
      data: {
        klaimId: params.id,
        aktorId: params.actorId,
        aksi: params.aksiLog,
        statusSebelum: params.fromStatus,
        statusSesudah: "DIBATALKAN",
        ringkasanPerubahan: `Klaim ${klaim.nomorKlaim} dibatalkan. Alasan: ${params.alasan}. ${restockSummary}`,
      },
    });

    return { nomorKlaim: klaim.nomorKlaim, restockedPorsi, skippedBatches };
  }

  private async cancel(
    tx: Prisma.TransactionClient,
    command: KlaimTransitionCommand,
  ): Promise<KlaimDetailRecord> {
    await this.cancelPreparedInTx(tx, {
      id: command.id,
      actorId: command.actorId,
      fromStatus: command.fromStatus,
      aksiLog: "BATALKAN_KLAIM",
      alasan: command.alasan ?? "",
      now: new Date(),
    });

    return tx.klaimPangan.findUniqueOrThrow({
      where: { id: command.id },
      include: klaimDetailInclude,
    });
  }
}
