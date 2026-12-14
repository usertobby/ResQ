import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import type {
  DashboardSummary,
  DampakMetrics,
  PeringatanBatch,
  SatuanBreakdownItem,
  StokKategoriSummary,
} from "../../domain/dashboard/DashboardSummary";
import type { IDashboardRepository } from "../../domain/dashboard/ports/IDashboardRepository";
import { AppError } from "../../domain/errors/AppError";
import { detailSetaraPorsi, type KlaimFilters } from "../../domain/klaim/KlaimPangan";
import { PRIORITAS_KLAIM, STATUS_KLAIM } from "../../domain/klaim/KlaimStateMachine";
import { JUMLAH_KRITERIA_QC, SATUAN_PANGAN, type BatchPangan } from "../../domain/pangan/BatchPangan";
import { buildKlaimWhereClause } from "./buildKlaimWhereClause";

const RAWAN_BASI_MS = 3 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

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

    const [klaims, batches, kategoriList, recentLogs] = await Promise.all([
      this.prisma.klaimPangan.findMany({
        where,
        select: {
          status: true,
          prioritas: true,
          createdAt: true,
          disetujuiPada: true,
          batasPengambilan: true,
          diambilPada: true,
          alasanPenolakan: true,
          details: {
            select: {
              jumlahPorsi: true,
              batch: { select: { satuan: true, porsiPerSatuan: true } },
            },
          },
        },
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

    const statusCount = new Map<(typeof STATUS_KLAIM)[number], number>();
    const prioritasCount = new Map<(typeof PRIORITAS_KLAIM)[number], number>();
    const satuanMap = new Map<string, SatuanBreakdownItem>(
      SATUAN_PANGAN.map((satuan) => [
        satuan,
        { satuan, dimintaUnit: 0, disiapkanUnit: 0, diambilUnit: 0, stokLayakUnit: 0 },
      ]),
    );
    const getSatuanRow = (satuan: string) => {
      let row = satuanMap.get(satuan);
      if (!row) {
        row = { satuan, dimintaUnit: 0, disiapkanUnit: 0, diambilUnit: 0, stokLayakUnit: 0 };
        satuanMap.set(satuan, row);
      }
      return row;
    };

    let totalPorsiDiminta = 0;
    let totalPorsiDisiapkan = 0;
    let totalPorsiDiambil = 0;
    let klaimMenungguAmbil = 0;
    let klaimLewatTenggat = 0;
    let porsiLewatTenggat = 0;
    let klaimNoShow = 0;
    let waitApprovalTotalHours = 0;
    let waitApprovalCount = 0;
    let waitPickupTotalHours = 0;
    let waitPickupCount = 0;

    for (const klaim of klaims) {
      statusCount.set(klaim.status, (statusCount.get(klaim.status) ?? 0) + 1);
      prioritasCount.set(klaim.prioritas, (prioritasCount.get(klaim.prioritas) ?? 0) + 1);

      const isPrepared = klaim.status === "DISETUJUI_DISIAPKAN";
      const isPickedUp = klaim.status === "DIAMBIL_MITRA";
      const isOverdue =
        isPrepared &&
        klaim.batasPengambilan !== null &&
        klaim.batasPengambilan.getTime() <= now.getTime();

      if (isPrepared) klaimMenungguAmbil += 1;
      if (isOverdue) klaimLewatTenggat += 1;
      if (klaim.status === "DIBATALKAN" && klaim.alasanPenolakan?.includes("[NO-SHOW")) {
        klaimNoShow += 1;
      }
      if (klaim.disetujuiPada) {
        waitApprovalTotalHours += Math.max(
          0,
          (klaim.disetujuiPada.getTime() - klaim.createdAt.getTime()) / HOUR_MS,
        );
        waitApprovalCount += 1;
      }
      if (klaim.diambilPada && klaim.disetujuiPada) {
        waitPickupTotalHours += Math.max(
          0,
          (klaim.diambilPada.getTime() - klaim.disetujuiPada.getTime()) / HOUR_MS,
        );
        waitPickupCount += 1;
      }

      for (const detail of klaim.details) {
        const setara = detailSetaraPorsi(detail);
        const satuanRow = getSatuanRow(detail.batch.satuan);
        satuanRow.dimintaUnit += detail.jumlahPorsi;
        totalPorsiDiminta += setara;

        if (isPrepared) {
          totalPorsiDisiapkan += setara;
          satuanRow.disiapkanUnit += detail.jumlahPorsi;
          if (isOverdue) porsiLewatTenggat += setara;
        } else if (isPickedUp) {
          totalPorsiDiambil += setara;
          satuanRow.diambilUnit += detail.jumlahPorsi;
        }
      }
    }

    const stokByKategori = new Map<number, number>();
    let porsiKedaluwarsaStok = 0;
    let porsiGagalQc = 0;
    for (const batch of batches) {
      const expired = isExpired(batch, now);
      const qcOk = isQcLulus(batch);
      const setaraStok = batch.stokTersedia * (batch.porsiPerSatuan ?? 1);

      if (expired) {
        porsiKedaluwarsaStok += setaraStok;
        continue;
      }
      if (hasCompleteQc(batch) && !qcOk) {
        porsiGagalQc += setaraStok;
        continue;
      }
      if (batch.stokTersedia <= 0 || !qcOk) continue;

      stokByKategori.set(
        batch.kategoriId,
        (stokByKategori.get(batch.kategoriId) ?? 0) + setaraStok,
      );
      getSatuanRow(batch.satuan).stokLayakUnit += batch.stokTersedia;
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

    const roundOneDecimal = (total: number, count: number): number | null =>
      count > 0 ? Math.round((total / count) * 10) / 10 : null;

    const dampak: DampakMetrics = {
      porsiKedaluwarsaStok,
      porsiGagalQc,
      klaimMenungguAmbil,
      klaimLewatTenggat,
      porsiLewatTenggat,
      klaimNoShow,
      rataRataJamTungguPersetujuan: roundOneDecimal(waitApprovalTotalHours, waitApprovalCount),
      rataRataJamTungguPengambilan: roundOneDecimal(waitPickupTotalHours, waitPickupCount),
      rasioPenyaluranPersen:
        totalPorsiDiminta > 0 ? Math.round((totalPorsiDiambil / totalPorsiDiminta) * 100) : null,
    };

    return {
      totalKlaim: klaims.length,
      totalPorsiDiminta,
      totalPorsiDisiapkan,
      totalPorsiDiambil,
      byStatus: STATUS_KLAIM.map((status) => ({
        status,
        count: statusCount.get(status) ?? 0,
      })),
      byPrioritas: PRIORITAS_KLAIM.map((prioritas) => ({
        prioritas,
        count: prioritasCount.get(prioritas) ?? 0,
      })),
      stokPerKategori,
      satuanBreakdown: [...satuanMap.values()],
      dampak,
      peringatanBatch,
      recentLogs,
      generatedAt: now.toISOString(),
    };
  }
}
