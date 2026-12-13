import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import cookieParser from "cookie-parser";
import express from "express";
import type { Server } from "node:http";
import { ApproveKlaimUseCase } from "../../../application/klaim/ApproveKlaimUseCase";
import { CancelKlaimUseCase } from "../../../application/klaim/CancelKlaimUseCase";
import { CreateKlaimUseCase } from "../../../application/klaim/CreateKlaimUseCase";
import { GetKlaimDetailUseCase } from "../../../application/klaim/GetKlaimDetailUseCase";
import { ListKlaimUseCase } from "../../../application/klaim/ListKlaimUseCase";
import { TransitionKlaimUseCase } from "../../../application/klaim/TransitionKlaimUseCase";
import { AuthUser, type AuthUserProps } from "../../../domain/auth/AuthUser";
import type { ITokenService } from "../../../domain/auth/ports/ITokenService";
import { AppError } from "../../../domain/errors/AppError";
import type { KlaimDetailRecord } from "../../../domain/klaim/KlaimPangan";
import { KLAIM_TRANSITION_RULES } from "../../../domain/klaim/KlaimStateMachine";
import type { IKlaimRepository } from "../../../domain/klaim/ports/IKlaimRepository";
import { KlaimController } from "../controllers/KlaimController";
import { AuthMiddleware } from "../middlewares/AuthMiddleware";
import { errorMiddleware } from "../middlewares/errorMiddleware";
import { createKlaimRouter } from "./klaimRoutes";

const mitraProps: AuthUserProps = {
  id: 3, nama: "Budi", email: "mitra@resq.id", role: "MITRA_PENERIMA",
  donaturId: null, mitraPenerimaId: 3,
};
const otherMitraProps: AuthUserProps = { ...mitraProps, id: 4, mitraPenerimaId: 4 };
const donaturProps: AuthUserProps = {
  id: 2, nama: "Sinta", email: "donatur@resq.id", role: "DONATUR",
  donaturId: 1, mitraPenerimaId: null,
};
const adminProps: AuthUserProps = {
  id: 1, nama: "Raka", email: "admin@resq.id", role: "ADMIN_FOODBANK",
  donaturId: null, mitraPenerimaId: null,
};

const fakeRecord: KlaimDetailRecord = {
  id: 1,
  nomorKlaim: "KLM-2026-0001",
  mitraPenerimaId: 3,
  pemohonId: 3,
  prioritas: "REGULER",
  status: "DIAJUKAN",
  catatanKebutuhan: null,
  alasanPenolakan: null,
  disetujuiPada: null,
  createdAt: new Date("2026-12-10T00:00:00Z"),
  updatedAt: new Date("2026-12-10T00:00:00Z"),
  mitraPenerima: {
    id: 3, kodeMitra: "MTR-001", nama: "Panti", kota: "Surabaya",
    jumlahPenerimaManfaat: 40, kuotaHarianPorsi: 50,
  },
  pemohon: { id: 3, nama: "Budi", email: "mitra@resq.id", role: "MITRA_PENERIMA" },
  details: [{
    id: 1,
    klaimId: 1,
    batchId: 1,
    jumlahPorsi: 5,
    statusVerifikasiItem: "MENUNGGU",
    batch: {
      id: 1, kodeBatch: "B-1", namaPangan: "Roti", donaturId: 1, kategoriId: 1,
      stokAwal: 10, stokTersedia: 10, stokMinimum: 2, qcRevision: 0, satuan: "Kotak",
      waktuDiterima: new Date("2026-01-01T00:00:00Z"),
      batasKonsumsi: new Date("2099-01-01T00:00:00Z"),
      donatur: { id: 1, kodeDonatur: "D-1", nama: "Bakery", jenisUsaha: "Bakery", alamat: "-", kontak: "-" },
      kategori: { id: 1, kode: "BAKERY", nama: "Bakery", deskripsi: "Roti" },
      hasilQc: [],
    },
  }],
  logs: [],
};

const verifiedRecord: KlaimDetailRecord = {
  ...fakeRecord,
  id: 2,
  nomorKlaim: "KLM-2026-0002",
  status: "DIVERIFIKASI",
};

const repository: IKlaimRepository = {
  list: async () => ({ items: [fakeRecord], total: 1 }),
  findById: async (id) => (id === 1 ? fakeRecord : id === 2 ? verifiedRecord : null),
  getUsedQuotaToday: async () => 10,
  create: async (data) => ({ ...fakeRecord, ...data }),
  transition: async (command) => ({
    ...(command.id === 2 ? verifiedRecord : fakeRecord),
    status: KLAIM_TRANSITION_RULES[command.aksi].to,
  }),
};

const tokenService: ITokenService = {
  sign: (payload) => Buffer.from(JSON.stringify(payload)).toString("base64url"),
  verify: (token) => {
    try {
      return new AuthUser(JSON.parse(Buffer.from(token, "base64url").toString("utf8")) as AuthUserProps);
    } catch {
      throw AppError.unauthorized("Token invalid.", "INVALID_TOKEN");
    }
  },
};

describe("Klaim HTTP routes", () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    const controller = new KlaimController(
      new ListKlaimUseCase(repository),
      new GetKlaimDetailUseCase(repository),
      new CreateKlaimUseCase(repository),
      new ApproveKlaimUseCase(repository),
      new CancelKlaimUseCase(repository),
      new TransitionKlaimUseCase(repository),
    );
    app.use("/api/klaim", createKlaimRouter(controller, new AuthMiddleware(tokenService, "resq_token")));
    app.use(errorMiddleware);

    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const address = server.address();
        if (address && typeof address === "object") {
          baseUrl = `http://127.0.0.1:${address.port}/api/klaim`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it("POST /api/klaim mengembalikan 201 untuk mitra, 400 untuk duplikat batchId, dan 403 untuk DONATUR", async () => {
    const mitraToken = tokenService.sign(mitraProps);
    const created = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${mitraToken}` },
      body: JSON.stringify({ items: [{ batchId: 1, jumlahPorsi: 4 }] }),
    });
    expect(created.status).toBe(201);

    const dup = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${mitraToken}` },
      body: JSON.stringify({ items: [{ batchId: 1, jumlahPorsi: 2 }, { batchId: 1, jumlahPorsi: 3 }] }),
    });
    expect(dup.status).toBe(400);

    const forbidden = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenService.sign(donaturProps)}`,
      },
      body: JSON.stringify({ items: [{ batchId: 1, jumlahPorsi: 2 }] }),
    });
    expect(forbidden.status).toBe(403);
  });

  it("GET /api/klaim dan GET /api/klaim/:id menegakkan autentikasi dan isolasi mitra", async () => {
    expect((await fetch(baseUrl)).status).toBe(401);

    const list = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${tokenService.sign(mitraProps)}` },
    });
    expect(list.status).toBe(200);
    expect(await list.json()).toMatchObject({ meta: { total: 1, page: 1, limit: 10, totalPages: 1 } });

    const forbiddenDetail = await fetch(`${baseUrl}/1`, {
      headers: { Authorization: `Bearer ${tokenService.sign(otherMitraProps)}` },
    });
    expect(forbiddenDetail.status).toBe(403);
  });

  it("PATCH /api/klaim/:id/verifikasi hanya untuk ADMIN_FOODBANK", async () => {
    const forbidden = await fetch(`${baseUrl}/1/verifikasi`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenService.sign(mitraProps)}` },
    });
    expect(forbidden.status).toBe(403);

    const verified = await fetch(`${baseUrl}/1/verifikasi`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenService.sign(adminProps)}` },
    });
    expect(verified.status).toBe(200);
  });

  it("PATCH /api/klaim/:id/setujui hanya untuk ADMIN_FOODBANK dan status DIVERIFIKASI", async () => {
    const forbidden = await fetch(`${baseUrl}/2/setujui`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenService.sign(mitraProps)}` },
    });
    expect(forbidden.status).toBe(403);

    const conflict = await fetch(`${baseUrl}/1/setujui`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenService.sign(adminProps)}` },
    });
    expect(conflict.status).toBe(409);

    const approved = await fetch(`${baseUrl}/2/setujui`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenService.sign(adminProps)}` },
    });
    expect(approved.status).toBe(200);
  });

  it("PATCH /api/klaim/:id/batalkan memvalidasi alasan >= 5 karakter dan isolasi mitra", async () => {
    const shortReason = await fetch(`${baseUrl}/1/batalkan`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenService.sign(mitraProps)}` },
      body: JSON.stringify({ alasan: "ok" }),
    });
    expect(shortReason.status).toBe(400);

    const otherMitra = await fetch(`${baseUrl}/1/batalkan`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenService.sign(otherMitraProps)}` },
      body: JSON.stringify({ alasan: "Batal sepihak mitra lain" }),
    });
    expect(otherMitra.status).toBe(403);

    const canceled = await fetch(`${baseUrl}/1/batalkan`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenService.sign(mitraProps)}` },
      body: JSON.stringify({ alasan: "Jadwal distribusi diundur" }),
    });
    expect(canceled.status).toBe(200);
  });
});
