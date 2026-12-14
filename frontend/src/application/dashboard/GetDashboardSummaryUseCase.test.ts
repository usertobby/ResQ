import { describe, expect, it, mock } from "bun:test";
import type { IDashboardRepository } from "@/domain/dashboard/ports/IDashboardRepository";
import type { DashboardFilters, DashboardSummary } from "@/domain/klaim/KlaimTypes";
import { GetDashboardSummaryUseCase } from "./GetDashboardSummaryUseCase";

const summary: DashboardSummary = {
  totalKlaim: 24,
  totalPorsiDiminta: 120,
  totalPorsiDisiapkan: 30,
  totalPorsiDiambil: 40,
  byStatus: [],
  byPrioritas: [],
  stokPerKategori: [],
  satuanBreakdown: [],
  dampak: {
    porsiKedaluwarsaStok: 15,
    porsiGagalQc: 20,
    klaimMenungguAmbil: 4,
    klaimLewatTenggat: 1,
    porsiLewatTenggat: 10,
    klaimNoShow: 0,
    rataRataJamTungguPersetujuan: 2.0,
    rataRataJamTungguPengambilan: 1.5,
    rasioPenyaluranPersen: 33,
  },
  peringatanBatch: {
    rawanBasi: [],
    stokKritis: [],
    belumQc: [],
    gagalQc: [],
    kedaluwarsa: [],
  },
  recentLogs: [],
  generatedAt: "2026-12-13T10:00:00.000Z",
};

describe("GetDashboardSummaryUseCase", () => {
  it("meneruskan filter dashboard ke repository dan mengembalikan ringkasannya", async () => {
    const repository: IDashboardRepository = {
      getSummary: mock(async (_filters: DashboardFilters) => summary),
    };
    const filters: DashboardFilters = {
      status: "DIAJUKAN",
      prioritas: "DARURAT",
      kategoriId: 2,
    };

    const result = await new GetDashboardSummaryUseCase(repository).execute(filters);

    expect(repository.getSummary).toHaveBeenCalledWith(filters);
    expect(result).toEqual(summary);
  });
});
