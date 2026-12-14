import { describe, expect, it } from "bun:test";
import { AuthUser } from "../auth/AuthUser";
import { AppError } from "../errors/AppError";
import { KlaimEntity } from "./KlaimEntity";
import { detailSetaraPorsi } from "./KlaimPangan";

const admin = new AuthUser({
  id: 1,
  nama: "Admin",
  email: "admin@resq.id",
  role: "ADMIN_FOODBANK",
  donaturId: null,
  mitraPenerimaId: null,
});

const mitraOwner = new AuthUser({
  id: 2,
  nama: "Mitra A",
  email: "mitra.a@resq.id",
  role: "MITRA_PENERIMA",
  donaturId: null,
  mitraPenerimaId: 10,
});

const mitraOther = new AuthUser({
  id: 3,
  nama: "Mitra B",
  email: "mitra.b@resq.id",
  role: "MITRA_PENERIMA",
  donaturId: null,
  mitraPenerimaId: 99,
});

const donatur = new AuthUser({
  id: 4,
  nama: "Donatur",
  email: "donatur@resq.id",
  role: "DONATUR",
  donaturId: 5,
  mitraPenerimaId: null,
});

describe("KlaimEntity Strict Domain Rules (docs/state-machine.svg)", () => {
  it("mengizinkan happy path DIAJUKAN -> DIVERIFIKASI -> DISETUJUI_DISIAPKAN -> DIAMBIL_MITRA", () => {
    const diajukan = new KlaimEntity({
      id: 1,
      nomorKlaim: "KLM-001",
      mitraPenerimaId: 10,
      prioritas: "REGULER",
      status: "DIAJUKAN",
    });
    expect(diajukan.assertTransition("MULAI_VERIFIKASI", admin).to).toBe("DIVERIFIKASI");

    const diverifikasi = new KlaimEntity({ ...diajukan, status: "DIVERIFIKASI" });
    expect(diverifikasi.assertTransition("BATALKAN", mitraOwner, "Kebutuhan mitra berubah").to).toBe("DIBATALKAN");
    const approveRule = diverifikasi.assertTransition("SETUJUI_SIAPKAN", admin);
    expect(approveRule.to).toBe("DISETUJUI_DISIAPKAN");
    expect(approveRule.isAtomicStockChange).toBe(true);

    const disetujui = new KlaimEntity({ ...diajukan, status: "DISETUJUI_DISIAPKAN" });
    expect(disetujui.requiresSmartRestockOnCancel()).toBe(true);
    expect(disetujui.assertTransition("KONFIRMASI_DIAMBIL", mitraOwner).to).toBe("DIAMBIL_MITRA");
  });

  it("mewajibkan alasan >= 5 karakter saat TOLAK dan BATALKAN", () => {
    const diajukan = new KlaimEntity({
      id: 2,
      nomorKlaim: "KLM-002",
      mitraPenerimaId: 10,
      prioritas: "DARURAT",
      status: "DIAJUKAN",
    });
    expect(diajukan.isDarurat()).toBe(true);
    expect(() => diajukan.assertTransition("TOLAK", admin, "ok")).toThrow(AppError);
    expect(diajukan.assertTransition("TOLAK", admin, "Batch tidak memenuhi suhu aman").to).toBe(
      "DITOLAK",
    );
    expect(
      diajukan.assertTransition("BATALKAN", mitraOwner, "Jadwal penjemputan berubah").to,
    ).toBe("DIBATALKAN");
  });

  it("menolak isolasi mitra lain dan peran tidak berhak dengan 403", () => {
    const disetujui = new KlaimEntity({
      id: 3,
      nomorKlaim: "KLM-003",
      mitraPenerimaId: 10,
      prioritas: "REGULER",
      status: "DISETUJUI_DISIAPKAN",
    });

    try {
      disetujui.assertTransition("KONFIRMASI_DIAMBIL", mitraOther);
      expect.unreachable("Harus melempar 403 untuk mitra lain");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(403);
    }

    expect(disetujui.getAllowedActions(donatur.role)).toEqual([]);
  });

  it("menolak transisi melompat dan aksi dari status terminal dengan 409", () => {
    const terminal = new KlaimEntity({
      id: 4,
      nomorKlaim: "KLM-004",
      mitraPenerimaId: 10,
      prioritas: "REGULER",
      status: "DIAMBIL_MITRA",
    });
    expect(terminal.isTerminal()).toBe(true);
    expect(terminal.getAllowedActions("ADMIN_FOODBANK")).toEqual([]);

    try {
      terminal.assertTransition("BATALKAN", admin, "Pembatalan terlambat");
      expect.unreachable("Harus melempar 409 untuk status terminal");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(409);
    }
  });

  it("detailSetaraPorsi memakai porsiPerSatuan dan fallback ke 1 bila kosong agar tidak NaN", () => {
    expect(detailSetaraPorsi({ jumlahPorsi: 4, batch: { porsiPerSatuan: 3 } })).toBe(12);
    expect(detailSetaraPorsi({ jumlahPorsi: 4, batch: {} })).toBe(4);
    expect(detailSetaraPorsi({ jumlahPorsi: 4, batch: { porsiPerSatuan: null } })).toBe(4);
  });
});
