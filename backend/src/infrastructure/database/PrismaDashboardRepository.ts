import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import type {
  DashboardSummary,
  PeringatanBatch,
  StokKategoriSummary,
} from "../../domain/dashboard/DashboardSummary";
import type { IDashboardRepository } from "../../domain/dashboard/ports/IDashboardRepository";
import { AppError } from "../../domain/errors/AppError";
import type { KlaimFilters } from "../../domain/klaim/KlaimPangan";
import { PRIORITAS_KLAIM, STATUS_KLAIM } from "../../domain/klaim/KlaimStateMachine";
import { JUMLAH_KRITERIA_QC, type BatchPangan } from "../../domain/pangan/BatchPangan";
import { buildKlaimWhereClause } from "./buildKlaimWhereClause";

const RAWAN_BASI_MS = 3 * 60 * 60 * 1000;
const APPROVED_STATUSES = ["DISETUJUI_DISIAPKAN", "DIAMBIL_MITRA"] as const;

const batchInclude = {
  donatur: true,
  kategori: true,
  hasilQc: {
    include: { kriteria: true },
    orderBy: { kriteriaId: "asc" },
  },
} as const satisfies Prisma.BatchPanganInclude;

function buildBatchScope(filters: KlaimFilters, actor: AuthUser): Prisma.BatchPanganWhereInput {
  const conditions: Prisma.BatchPanganWhereInput[] = [];

  if (actor.isDonatur()) {
    if (actor.donaturId === null) throw AppError.forbidden();
    conditions.push({ donaturId: actor.donaturId });
  }
  if (filters.kategoriId !== undefined) conditions.push({ kategoriId: filters.kategoriId });
  if (filters.donaturId !== undefined) conditions.push({ donaturId: filters.donaturId });

  return conditions.length > 0 ? { AND: conditions } : {};
}

function hasCompleteQc(batch: Pick<BatchPangan, "hasilQc">): boolean {
  return batch.hasilQc.length === JUMLAH_KRITERIA_QC;
}

function isQcLulus(batch: Pick<BatchPangan, "hasilQc">): boolean {
  return hasCompleteQc(batch) && batch.hasilQc.every((item) => item.hasil === "LULUS");
}

function isExpired(batch: Pick<BatchPangan, "batasKonsumsi">, now: Date): boolean {
  return batch.batasKonsumsi.getTime() <= now.getTime();
}

export class PrismaDashboardRepository implements IDashboardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getSummary(filters: KlaimFilters, actor: AuthUser): Promise<DashboardSummary> {
    const now = new Date();
    const where = buildKlaimWhereClause(filters, actor);
    const approvedWhere: Prisma.KlaimPanganWhereInput = {
      AND: [where, { status: { in: [...APPROVED_STATUSES] } }],
    };

    const [totalKlaim, diminta, terselamatkan, statusGroups, prioritasGroups, batches, kategoriList, recentLogs] =
      await Promise.all([
        this.prisma.klaimPangan.count({ where }),
        this.prisma.detailKlaimPangan.aggregate({
          _sum: { jumlahPorsi: true },
          where: { klaim: where },
        }),
        this.prisma.detailKlaimPangan.aggregate({
          _sum: { jumlahPorsi: true },
          where: { klaim: approvedWhere },
        }),
        this.prisma.klaimPangan.groupBy({
          by: ["status"],
          where,
          _count: { _all: true },
        }),
        this.prisma.klaimPangan.groupBy({
          by: ["prioritas"],
          where,
          _count: { _all: true },
        }),
        this.prisma.batchPangan.findMany({
          where: buildBatchScope(filters, actor),
          include: batchInclude,
          orderBy: { id: "asc" },
        }),
        this.prisma.kategoriPangan.findMany({
          select: { id: true, kode: true, nama: true },
          orderBy: { id: "asc" },
        }),
        this.prisma.logDistribusiPangan.findMany({
          where: { klaim: where },
          include: { aktor: { select: { id: true, nama: true, role: true } } },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 8,
        }),
      ]);

    const statusCount = new Map(statusGroups.map((row) => [row.status, row._count._all]));
    const prioritasCount = new Map(
      prioritasGroups.map((row) => [row.prioritas, row._count._all]),
    );

    const stokByKategori = new Map<number, number>();
    for (const batch of batches) {
      if (batch.stokTersedia <= 0 || isExpired(batch, now) || !isQcLulus(batch)) continue;
      stokByKategori.set(
        batch.kategoriId,
        (stokByKategori.get(batch.kategoriId) ?? 0) + batch.stokTersedia,
      );
    }

    const stokPerKategori: StokKategoriSummary[] = kategoriList.map((kategori) => ({
      kategoriId: kategori.id,
      kode: kategori.kode,
      nama: kategori.nama,
      totalStokLayak: stokByKategori.get(kategori.id) ?? 0,
    }));

    const peringatanBatch: PeringatanBatch = {
      rawanBasi: batches
        .filter((batch) => {
          const remaining = batch.batasKonsumsi.getTime() - now.getTime();
          return remaining > 0 && remaining <= RAWAN_BASI_MS;
        })
        .sort((a, b) => a.batasKonsumsi.getTime() - b.batasKonsumsi.getTime()),
      stokKritis: batches
        .filter((batch) => batch.stokTersedia <= batch.stokMinimum)
        .sort((a, b) => a.stokTersedia - b.stokTersedia),
      belumQc: batches.filter((batch) => !hasCompleteQc(batch)),
      gagalQc: batches.filter(
        (batch) => hasCompleteQc(batch) && !isQcLulus(batch),
      ),
      kedaluwarsa: batches
        .filter((batch) => isExpired(batch, now))
        .sort((a, b) => a.batasKonsumsi.getTime() - b.batasKonsumsi.getTime()),
    };

    return {
      totalKlaim,
      totalPorsiDiminta: diminta._sum.jumlahPorsi ?? 0,
      totalPorsiTerselamatkan: terselamatkan._sum.jumlahPorsi ?? 0,
      byStatus: STATUS_KLAIM.map((status) => ({
        status,
        count: statusCount.get(status) ?? 0,
      })),
      byPrioritas: PRIORITAS_KLAIM.map((prioritas) => ({
        prioritas,
        count: prioritasCount.get(prioritas) ?? 0,
      })),
      stokPerKategori,
      peringatanBatch,
      recentLogs,
      generatedAt: now.toISOString(),
    };
  }
}
