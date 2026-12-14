import { describe, expect, it, mock } from "bun:test";
import { AuthUser } from "../../domain/auth/AuthUser";
import type { DashboardSummary } from "../../domain/dashboard/DashboardSummary";
import type { KlaimFilters } from "../../domain/klaim/KlaimPangan";
import type { IDashboardRepository } from "../../domain/dashboard/ports/IDashboardRepository";
import { GetDashboardSummaryUseCase } from "./GetDashboardSummaryUseCase";

const admin = new AuthUser({
  id: 1,
  nama: "Admin",
  email: "admin@resq.id",
  role: "ADMIN_FOODBANK",
  donaturId: null,
  mitraPenerimaId: null,
});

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
  it("memakai parser filter yang sama dengan GET /api/klaim tanpa pagination", async () => {
    const repository: IDashboardRepository = {
      getSummary: mock(async (_filters: KlaimFilters) => summary),
    };
    const result = await new GetDashboardSummaryUseCase(repository).execute({
      query: { status: "DIAJUKAN", prioritas: "", search: "  roti  ", limit: "10", page: "2" },
      actor: admin,
    });

    expect(repository.getSummary).toHaveBeenCalledWith(
      {
        search: "roti",
        status: "DIAJUKAN",
        prioritas: undefined,
        mitraPenerimaId: undefined,
        kategoriId: undefined,
        donaturId: undefined,
      },
      admin,
    );
    expect(result).toEqual(summary);
  });

  it("menolak aktor mitra/donatur tanpa entitas terkait (403)", async () => {
    const repository: IDashboardRepository = { getSummary: mock(async () => summary) };
    const invalidMitra = new AuthUser({
      ...admin.toProps(),
      id: 2,
      role: "MITRA_PENERIMA",
      mitraPenerimaId: null,
    });

    await expect(
      new GetDashboardSummaryUseCase(repository).execute({ query: {}, actor: invalidMitra }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(repository.getSummary).not.toHaveBeenCalled();
  });
});
