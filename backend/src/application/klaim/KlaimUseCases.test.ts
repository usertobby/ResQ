import { describe, expect, it, mock } from "bun:test";
import { ZodError } from "zod";
import { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type {
  CreateKlaimData,
  KlaimDetailRecord,
  KlaimListQuery,
  KlaimTransitionCommand,
} from "../../domain/klaim/KlaimPangan";
import { KLAIM_TRANSITION_RULES } from "../../domain/klaim/KlaimStateMachine";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import type { BatchPangan } from "../../domain/pangan/BatchPangan";
import { ApproveKlaimUseCase } from "./ApproveKlaimUseCase";
import { CancelKlaimUseCase } from "./CancelKlaimUseCase";
import { CreateKlaimUseCase } from "./CreateKlaimUseCase";
import { GetKlaimDetailUseCase } from "./GetKlaimDetailUseCase";
import { ListKlaimUseCase } from "./ListKlaimUseCase";
import { PickupKlaimUseCase } from "./PickupKlaimUseCase";
import { RejectKlaimUseCase } from "./RejectKlaimUseCase";
import { ReleaseOverdueKlaimUseCase } from "./ReleaseOverdueKlaimUseCase";
import { TransitionKlaimUseCase } from "./TransitionKlaimUseCase";
import { VerifyKlaimUseCase } from "./VerifyKlaimUseCase";

const admin = new AuthUser({
  id: 1, nama: "Admin", email: "admin@resq.id", role: "ADMIN_FOODBANK",
  donaturId: null, mitraPenerimaId: null,
});
const donatur = new AuthUser({ ...admin.toProps(), id: 2, role: "DONATUR", donaturId: 7 });
const mitra = new AuthUser({ ...admin.toProps(), id: 3, role: "MITRA_PENERIMA", mitraPenerimaId: 3 });

const sampleBatch: BatchPangan = {
  id: 10,
  kodeBatch: "BATCH-01",
  namaPangan: "Roti",
  donaturId: 7,
  kategoriId: 1,
  stokAwal: 20,
  stokTersedia: 12,
  stokMinimum: 5,
  qcRevision: 0,
  satuan: "Kotak",
  porsiPerSatuan: 2,
  suhuPenyimpanan: 21,
  caraPenyimpanan: "Box tertutup",
  catatanQc: "Layak edar",
  waktuDiterima: new Date("2026-01-01T00:00:00Z"),
  batasKonsumsi: new Date("2099-01-01T00:00:00Z"),
  donatur: { id: 7, kodeDonatur: "DNR-1", nama: "Bakery", jenisUsaha: "Bakery", alamat: "-", kontak: "-" },
  kategori: { id: 1, kode: "BAKERY", nama: "Bakery", deskripsi: "Roti" },
  hasilQc: [1, 2, 3, 4].map((kriteriaId) => ({
    id: kriteriaId,
    batchId: 10,
    kriteriaId,
    hasil: "LULUS" as const,
    diperiksaOlehId: 1,
    diperiksaPada: new Date(),
    kriteria: { id: kriteriaId, kode: `K-${kriteriaId}`, nama: "Kriteria", deskripsi: "Desc" },
  })),
};

const sampleKlaim: KlaimDetailRecord = {
  id: 1,
  nomorKlaim: "KLM-2026-0001",
  mitraPenerimaId: 3,
  pemohonId: 3,
  prioritas: "REGULER",
  status: "DIAJUKAN",
  catatanKebutuhan: "Distribusi rutin",
  alasanPenolakan: null,
  disetujuiPada: null,
  batasPengambilan: null,
  diambilPada: null,
  createdAt: new Date("2026-12-10T00:00:00Z"),
  updatedAt: new Date("2026-12-10T00:00:00Z"),
  mitraPenerima: {
    id: 3,
    kodeMitra: "MTR-003",
    nama: "Rumah Singgah Harapan",
    kota: "Surabaya",
    jumlahPenerimaManfaat: 18,
    kuotaHarianPorsi: 20,
  },
  pemohon: { id: 3, nama: "Nadia", email: "mitra@resq.id", role: "MITRA_PENERIMA" },
  details: [
    { id: 1, klaimId: 1, batchId: 10, jumlahPorsi: 8, statusVerifikasiItem: "MENUNGGU", batch: sampleBatch },
  ],
  logs: [
    {
      id: 1,
      klaimId: 1,
      aktorId: 3,
      aksi: "BUAT_KLAIM",
      statusSebelum: null,
      statusSesudah: "DIAJUKAN",
      ringkasanPerubahan: "Klaim dibuat",
      createdAt: new Date("2026-12-10T00:00:00Z"),
      aktor: { id: 3, nama: "Nadia", role: "MITRA_PENERIMA" },
    },
  ],
};

function fakeRepository(overrides?: { klaim?: KlaimDetailRecord | null; usedQuota?: number; total?: number }) {
  return {
    list: mock(async (_query: KlaimListQuery, _actor: AuthUser) => ({
      items: [sampleKlaim],
      total: overrides?.total ?? 24,
    })),
    findById: mock(async () => (overrides && "klaim" in overrides ? overrides.klaim! : sampleKlaim)),
    getUsedQuotaToday: mock(async () => overrides?.usedQuota ?? 15),
    create: mock(async (data: CreateKlaimData) => ({
      ...sampleKlaim,
      mitraPenerimaId: data.mitraPenerimaId,
      pemohonId: data.pemohonId,
      prioritas: data.prioritas,
      catatanKebutuhan: data.catatanKebutuhan,
    })),
    transition: mock(async (command: KlaimTransitionCommand) => ({
      ...sampleKlaim,
      status: KLAIM_TRANSITION_RULES[command.aksi].to,
      ...(command.alasan ? { alasanPenolakan: command.alasan } : {}),
    })),
    releaseOverduePickups: mock(async () => ({
      releasedCount: 1,
      restockedPorsi: 8,
      skippedBatches: [],
      releasedClaimNumbers: ["KLM-2026-0021"],
    })),
  } satisfies IKlaimRepository;
}

describe("CreateKlaimUseCase", () => {
  it("mengunci mitraPenerimaId dari aktor untuk MITRA_PENERIMA dan menyetujui ADMIN_FOODBANK", async () => {
    const repo = fakeRepository();
    const useCase = new CreateKlaimUseCase(repo);

    await useCase.execute({
      actor: mitra,
      body: {
        mitraPenerimaId: 999,
        prioritas: "DARURAT",
        catatanKebutuhan: "  Butuh cepat  ",
        items: [{ batchId: 10, jumlahPorsi: 4 }, { batchId: 11, jumlahPorsi: 2 }],
      },
    });
    expect(repo.create.mock.calls[0][0]).toEqual({
      mitraPenerimaId: 3,
      pemohonId: 3,
      prioritas: "DARURAT",
      catatanKebutuhan: "Butuh cepat",
      items: [{ batchId: 10, jumlahPorsi: 4 }, { batchId: 11, jumlahPorsi: 2 }],
    });

    await useCase.execute({
      actor: admin,
      body: { mitraPenerimaId: 2, items: [{ batchId: 10, jumlahPorsi: 5 }] },
    });
    expect(repo.create.mock.calls[1][0].mitraPenerimaId).toBe(2);
    expect(repo.create.mock.calls[1][0].prioritas).toBe("REGULER");
  });

  it("menolak DONATUR dengan 403 dan menolak duplikat batchId atau item kosong dengan ZodError", async () => {
    const repo = fakeRepository();
    const useCase = new CreateKlaimUseCase(repo);

    await expect(
      useCase.execute({ actor: donatur, body: { mitraPenerimaId: 1, items: [{ batchId: 10, jumlahPorsi: 1 }] } }),
    ).rejects.toMatchObject({ statusCode: 403, code: "ROLE_NOT_ALLOWED" });

    await expect(
      useCase.execute({ actor: mitra, body: { items: [] } }),
    ).rejects.toBeInstanceOf(ZodError);

    await expect(
      useCase.execute({
        actor: mitra,
        body: { items: [{ batchId: 10, jumlahPorsi: 2 }, { batchId: 10, jumlahPorsi: 3 }] },
      }),
    ).rejects.toBeInstanceOf(ZodError);

    await expect(
      useCase.execute({
        actor: mitra,
        body: { prioritas: "DARURAT", items: [{ batchId: 10, jumlahPorsi: 2 }] },
      }),
    ).rejects.toBeInstanceOf(ZodError);

    expect(repo.create).not.toHaveBeenCalled();
  });
});

describe("ListKlaimUseCase", () => {
  it("menerapkan default pagination/sorting, menghitung totalPorsi dan meta totalPages", async () => {
    const repo = fakeRepository({ total: 24 });
    const result = await new ListKlaimUseCase(repo).execute({ actor: admin, query: { status: "" } });

    expect(repo.list).toHaveBeenCalledWith(
      {
        search: undefined,
        status: undefined,
        prioritas: undefined,
        mitraPenerimaId: undefined,
        kategoriId: undefined,
        donaturId: undefined,
        sortBy: "createdAt",
        sortOrder: "desc",
        page: 1,
        limit: 10,
      },
      admin,
    );
    expect(result.meta).toEqual({ total: 24, page: 1, limit: 10, totalPages: 3 });
    expect(result.data[0].totalPorsi).toBe(16);
    expect(result.data[0].totalUnit).toBe(8);
  });

  it("menolak limit > 50 dengan ZodError", async () => {
    await expect(
      new ListKlaimUseCase(fakeRepository()).execute({ actor: admin, query: { limit: "51" } }),
    ).rejects.toBeInstanceOf(ZodError);
  });
});

describe("GetKlaimDetailUseCase", () => {
  it("mengembalikan detail klaim dengan kuota harian, kelayakan batch, log, dan allowedActions", async () => {
    const result = await new GetKlaimDetailUseCase(fakeRepository({ usedQuota: 15 })).execute({
      id: "1",
      actor: mitra,
    });

    expect(result.totalPorsi).toBe(16);
    expect(result.totalUnit).toBe(8);
    expect(result.kuotaHarian).toEqual({
      kuotaHarianPorsi: 20,
      terpakaiHariIni: 15,
      sisaKuotaHariIni: 5,
      totalPorsiKlaimIni: 16,
      melebihiKuota: true,
    });
    expect(result.details[0].isStokCukup).toBe(true);
    expect(result.details[0].setaraPorsi).toBe(16);
    expect(result.details[0].batch.isLayakKlaim).toBe(true);
    expect(result.allowedActions).toEqual(["BATALKAN"]);
  });

  it("menolak MITRA_PENERIMA mengakses klaim mitra lain dan DONATUR mengakses klaim tanpa batch miliknya (403)", async () => {
    const otherMitra = new AuthUser({ ...mitra.toProps(), mitraPenerimaId: 99 });
    await expect(
      new GetKlaimDetailUseCase(fakeRepository()).execute({ id: "1", actor: otherMitra }),
    ).rejects.toMatchObject({ statusCode: 403, code: "MITRA_SCOPE_VIOLATION" });

    const otherDonatur = new AuthUser({ ...donatur.toProps(), donaturId: 99 });
    await expect(
      new GetKlaimDetailUseCase(fakeRepository()).execute({ id: "1", actor: otherDonatur }),
    ).rejects.toMatchObject({ statusCode: 403, code: "DONATUR_SCOPE_VIOLATION" });
  });

  it("mengembalikan 404 saat klaim tidak ditemukan", async () => {
    await expect(
      new GetKlaimDetailUseCase(fakeRepository({ klaim: null })).execute({ id: "999", actor: admin }),
    ).rejects.toEqual(AppError.notFound("Klaim pangan tidak ditemukan."));
  });
});

function transitionRepository(initialStatus: KlaimDetailRecord["status"]) {
  let current: KlaimDetailRecord = { ...sampleKlaim, status: initialStatus };
  const transition = mock(async (command: KlaimTransitionCommand) => {
    current = {
      ...current,
      status: KLAIM_TRANSITION_RULES[command.aksi].to,
      alasanPenolakan: command.alasan ?? current.alasanPenolakan,
    };
    return current;
  });

  return {
    ...fakeRepository(),
    findById: mock(async () => current),
    transition,
  } satisfies IKlaimRepository;
}

describe("TransitionKlaimUseCase", () => {
  it("menjalankan aksi SETUJUI_SIAPKAN dari DIVERIFIKASI dan mengembalikan detail terbaru", async () => {
    const repo = transitionRepository("DIVERIFIKASI");
    const result = await new TransitionKlaimUseCase(repo).execute({
      id: "1",
      aksi: "SETUJUI_SIAPKAN",
      body: {},
      actor: admin,
    });

    expect(repo.transition).toHaveBeenCalledWith({
      id: 1,
      actorId: admin.id,
      aksi: "SETUJUI_SIAPKAN",
      fromStatus: "DIVERIFIKASI",
    });
    expect(result.status).toBe("DISETUJUI_DISIAPKAN");
  });

  it("menolak alasan TOLAK kurang dari 5 karakter dan tidak memanggil repository", async () => {
    const repo = transitionRepository("DIAJUKAN");

    await expect(
      new TransitionKlaimUseCase(repo).execute({
        id: "1",
        aksi: "TOLAK",
        body: { alasan: "ok" },
        actor: admin,
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: "REASON_REQUIRED" });
    expect(repo.transition).not.toHaveBeenCalled();
  });

  it("menolak mitra lain mengonfirmasi pengambilan (403) dan transisi terminal (409)", async () => {
    const repo = transitionRepository("DISETUJUI_DISIAPKAN");
    const otherMitra = new AuthUser({ ...mitra.toProps(), mitraPenerimaId: 99 });

    await expect(
      new TransitionKlaimUseCase(repo).execute({
        id: "1",
        aksi: "KONFIRMASI_DIAMBIL",
        body: {},
        actor: otherMitra,
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: "MITRA_SCOPE_VIOLATION" });

    const terminalRepo = transitionRepository("DIAMBIL_MITRA");
    await expect(
      new TransitionKlaimUseCase(terminalRepo).execute({
        id: "1",
        aksi: "BATALKAN",
        body: { alasan: "Pembatalan terlambat" },
        actor: admin,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "INVALID_STATUS_TRANSITION" });
  });
});

describe("ApproveKlaimUseCase and CancelKlaimUseCase", () => {
  it("ApproveKlaimUseCase menyetujui DIVERIFIKASI untuk admin dan menolak non-admin (403) atau status non-DIVERIFIKASI (409)", async () => {
    const repo = transitionRepository("DIVERIFIKASI");
    const approved = await new ApproveKlaimUseCase(repo).execute({ id: "1", actor: admin });

    expect(repo.transition).toHaveBeenCalledWith({
      id: 1,
      actorId: admin.id,
      aksi: "SETUJUI_SIAPKAN",
      fromStatus: "DIVERIFIKASI",
    });
    expect(approved.status).toBe("DISETUJUI_DISIAPKAN");

    await expect(
      new ApproveKlaimUseCase(repo).execute({ id: "1", actor: admin }),
    ).rejects.toMatchObject({ statusCode: 409, code: "INVALID_STATUS_TRANSITION" });

    await expect(
      new ApproveKlaimUseCase(transitionRepository("DIVERIFIKASI")).execute({ id: "1", actor: mitra }),
    ).rejects.toMatchObject({ statusCode: 403, code: "ROLE_NOT_ALLOWED" });
  });

  it("CancelKlaimUseCase membatalkan dari DIAJUKAN atau DISETUJUI_DISIAPKAN dengan alasan >= 5 karakter dan menjaga isolasi mitra", async () => {
    const submittedRepo = transitionRepository("DIAJUKAN");
    const canceledFromSubmitted = await new CancelKlaimUseCase(submittedRepo).execute({
      id: "1",
      body: { alasan: "Jadwal berubah mendadak" },
      actor: mitra,
    });
    expect(submittedRepo.transition).toHaveBeenCalledWith({
      id: 1,
      actorId: mitra.id,
      aksi: "BATALKAN",
      fromStatus: "DIAJUKAN",
      alasan: "Jadwal berubah mendadak",
    });
    expect(canceledFromSubmitted.status).toBe("DIBATALKAN");

    const approvedRepo = transitionRepository("DISETUJUI_DISIAPKAN");
    const canceledFromApproved = await new CancelKlaimUseCase(approvedRepo).execute({
      id: "1",
      body: { alasanPembatalan: "Kendaraan penjemputan rusak" },
      actor: admin,
    });
    expect(approvedRepo.transition).toHaveBeenCalledWith({
      id: 1,
      actorId: admin.id,
      aksi: "BATALKAN",
      fromStatus: "DISETUJUI_DISIAPKAN",
      alasan: "Kendaraan penjemputan rusak",
    });
    expect(canceledFromApproved.status).toBe("DIBATALKAN");

    const otherMitra = new AuthUser({ ...mitra.toProps(), mitraPenerimaId: 99 });
    await expect(
      new CancelKlaimUseCase(transitionRepository("DISETUJUI_DISIAPKAN")).execute({
        id: "1",
        body: { alasan: "Batal sepihak" },
        actor: otherMitra,
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: "MITRA_SCOPE_VIOLATION" });

    await expect(
      new CancelKlaimUseCase(transitionRepository("DIAJUKAN")).execute({
        id: "1",
        body: { alasan: "abc" },
        actor: mitra,
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: "REASON_REQUIRED" });

    const verifiedRepo = transitionRepository("DIVERIFIKASI");
    const canceledFromVerified = await new CancelKlaimUseCase(verifiedRepo).execute({
      id: "1",
      body: { alasan: "Kebutuhan mitra berubah saat verifikasi" },
      actor: mitra,
    });
    expect(canceledFromVerified.status).toBe("DIBATALKAN");

    await expect(
      new CancelKlaimUseCase(transitionRepository("DITOLAK")).execute({
        id: "1",
        body: { alasan: "Tidak boleh dari status terminal ditolak" },
        actor: admin,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "INVALID_STATUS_TRANSITION" });

    const releaseUseCase = new ReleaseOverdueKlaimUseCase(verifiedRepo);
    await expect(releaseUseCase.execute({ actor: mitra })).rejects.toMatchObject({
      statusCode: 403,
      code: "ROLE_NOT_ALLOWED",
    });
    expect((await releaseUseCase.execute({ actor: admin })).releasedCount).toBe(1);
  });
});

describe("VerifyKlaimUseCase, RejectKlaimUseCase, and PickupKlaimUseCase", () => {
  it("VerifyKlaimUseCase memindahkan DIAJUKAN ke DIVERIFIKASI untuk admin dan menolak non-admin atau status salah", async () => {
    const repo = transitionRepository("DIAJUKAN");
    const verified = await new VerifyKlaimUseCase(repo).execute({ id: "1", actor: admin });

    expect(repo.transition).toHaveBeenCalledWith({
      id: 1,
      actorId: admin.id,
      aksi: "MULAI_VERIFIKASI",
      fromStatus: "DIAJUKAN",
    });
    expect(verified.status).toBe("DIVERIFIKASI");

    await expect(
      new VerifyKlaimUseCase(repo).execute({ id: "1", actor: admin }),
    ).rejects.toMatchObject({ statusCode: 409, code: "INVALID_STATUS_TRANSITION" });

    await expect(
      new VerifyKlaimUseCase(transitionRepository("DIAJUKAN")).execute({ id: "1", actor: mitra }),
    ).rejects.toMatchObject({ statusCode: 403, code: "ROLE_NOT_ALLOWED" });
  });

  it("RejectKlaimUseCase menerima alasanPenolakan, menolak alasan kosong/pendek (400), dan bekerja dari DIAJUKAN maupun DIVERIFIKASI", async () => {
    const repo = transitionRepository("DIVERIFIKASI");
    const rejected = await new RejectKlaimUseCase(repo).execute({
      id: "1",
      body: { alasanPenolakan: "Batch tidak layak kirim" },
      actor: admin,
    });

    expect(repo.transition).toHaveBeenCalledWith({
      id: 1,
      actorId: admin.id,
      aksi: "TOLAK",
      fromStatus: "DIVERIFIKASI",
      alasan: "Batch tidak layak kirim",
    });
    expect(rejected.status).toBe("DITOLAK");
    expect(rejected.alasanPenolakan).toBe("Batch tidak layak kirim");

    const missingReasonRepo = transitionRepository("DIAJUKAN");
    await expect(
      new RejectKlaimUseCase(missingReasonRepo).execute({ id: "1", body: {}, actor: admin }),
    ).rejects.toMatchObject({ statusCode: 400, code: "REASON_REQUIRED" });
    await expect(
      new RejectKlaimUseCase(missingReasonRepo).execute({
        id: "1",
        body: { alasanPenolakan: "abcd" },
        actor: admin,
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: "REASON_REQUIRED" });
    expect(missingReasonRepo.transition).not.toHaveBeenCalled();

    const fromSubmitted = await new RejectKlaimUseCase(missingReasonRepo).execute({
      id: "1",
      body: { alasan: "Permintaan dibatalkan admin" },
      actor: admin,
    });
    expect(fromSubmitted.status).toBe("DITOLAK");
  });

  it("PickupKlaimUseCase mengonfirmasi pengambilan untuk admin & mitra pemilik serta menolak lompat status (409) atau donatur (403)", async () => {
    const adminRepo = transitionRepository("DISETUJUI_DISIAPKAN");
    const pickedByAdmin = await new PickupKlaimUseCase(adminRepo).execute({ id: "1", actor: admin });
    expect(pickedByAdmin.status).toBe("DIAMBIL_MITRA");

    const mitraRepo = transitionRepository("DISETUJUI_DISIAPKAN");
    const pickedByMitra = await new PickupKlaimUseCase(mitraRepo).execute({ id: "1", actor: mitra });
    expect(pickedByMitra.status).toBe("DIAMBIL_MITRA");

    await expect(
      new PickupKlaimUseCase(transitionRepository("DIAJUKAN")).execute({ id: "1", actor: mitra }),
    ).rejects.toMatchObject({ statusCode: 409, code: "INVALID_STATUS_TRANSITION" });

    await expect(
      new PickupKlaimUseCase(transitionRepository("DISETUJUI_DISIAPKAN")).execute({ id: "1", actor: donatur }),
    ).rejects.toMatchObject({ statusCode: 403, code: "ROLE_NOT_ALLOWED" });
  });
});
