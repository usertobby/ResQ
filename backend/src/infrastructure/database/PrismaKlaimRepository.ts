import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type {
  CreateKlaimData,
  KlaimDetailRecord,
  KlaimListQuery,
} from "../../domain/klaim/KlaimPangan";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import { buildKlaimWhereClause } from "./buildKlaimWhereClause";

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
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const agg = await this.prisma.detailKlaimPangan.aggregate({
      _sum: { jumlahPorsi: true },
      where: {
        klaim: {
          mitraPenerimaId,
          status: { in: ["DISETUJUI_DISIAPKAN", "DIAMBIL_MITRA"] },
          disetujuiPada: { gte: startOfDay, lt: endOfDay },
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
}
