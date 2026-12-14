import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import cookieParser from "cookie-parser";
import express from "express";
import type { Server } from "node:http";
import { GetMeUseCase } from "../../../application/auth/GetMeUseCase";
import { LoginUseCase } from "../../../application/auth/LoginUseCase";
import { AuthUser, type AuthUserProps } from "../../../domain/auth/AuthUser";
import type { IPasswordHasher } from "../../../domain/auth/ports/IPasswordHasher";
import type { ITokenService } from "../../../domain/auth/ports/ITokenService";
import type {
  IUserRepository,
  UserProfile,
  UserWithPassword,
} from "../../../domain/auth/ports/IUserRepository";
import { AppError } from "../../../domain/errors/AppError";
import { AuthController } from "../controllers/AuthController";
import { AuthMiddleware } from "../middlewares/AuthMiddleware";
import { errorMiddleware } from "../middlewares/errorMiddleware";
import { createAuthRouter } from "./authRoutes";

const fakeProfile: UserProfile = {
  id: 4,
  nama: "Nadia Putri (Rumah Singgah Harapan)",
  email: "mitra.singgah@resq.id",
  role: "MITRA_PENERIMA",
  donaturId: null,
  mitraPenerimaId: 3,
  donatur: null,
  mitraPenerima: {
    id: 3,
    kodeMitra: "MTR-003",
    nama: "Rumah Singgah Harapan",
    kota: "Surabaya Utara",
    jumlahPenerimaManfaat: 18,
    kuotaHarianPorsi: 20,
  },
};

const fakeUser: UserWithPassword = {
  id: fakeProfile.id,
  nama: fakeProfile.nama,
  email: fakeProfile.email,
  role: fakeProfile.role,
  donaturId: fakeProfile.donaturId,
  mitraPenerimaId: fakeProfile.mitraPenerimaId,
  passwordHash: "hashed:password123",
};

const userRepository: IUserRepository = {
  findByEmail: async (email) => (email === fakeUser.email ? fakeUser : null),
  findById: async (id) => (id === fakeProfile.id ? fakeProfile : null),
};

const passwordHasher: IPasswordHasher = {
  hash: async (plain) => `hashed:${plain}`,
  compare: async (plain, hashed) => `hashed:${plain}` === hashed,
};

const tokenService: ITokenService = {
  sign: (payload) => Buffer.from(JSON.stringify(payload)).toString("base64url"),
  verify: (token) => {
    try {
      const parsed = JSON.parse(Buffer.from(token, "base64url").toString("utf8")) as AuthUserProps;
      return new AuthUser(parsed);
    } catch {
      throw AppError.unauthorized("Token tidak valid.", "INVALID_TOKEN");
    }
  },
};

describe("Auth HTTP routes", () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    app.use(cookieParser());

    const controller = new AuthController(
      new LoginUseCase(userRepository, passwordHasher, tokenService),
      new GetMeUseCase(userRepository),
      "resq_token",
      {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        path: "/",
        maxAge: 24 * 60 * 60 * 1000,
      },
    );
    const auth = new AuthMiddleware(tokenService, "resq_token");

    app.use("/api/auth", createAuthRouter(controller, auth));
    app.use(errorMiddleware);

    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const address = server.address();
        if (address && typeof address === "object") {
          baseUrl = `http://127.0.0.1:${address.port}/api/auth`;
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

  it("login valid mengembalikan 200, Set-Cookie HttpOnly SameSite=Lax, dan { token, user }", async () => {
    const res = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "mitra.singgah@resq.id", password: "password123" }),
    });
    const setCookie = res.headers.get("set-cookie") ?? "";
    const body = (await res.json()) as { token: string; user: AuthUserProps };

    expect(res.status).toBe(200);
    expect(setCookie).toContain(`resq_token=${body.token}`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(body.user).toEqual({
      id: 4,
      nama: fakeProfile.nama,
      email: fakeProfile.email,
      role: "MITRA_PENERIMA",
      donaturId: null,
      mitraPenerimaId: 3,
    });
  });

  it("login salah mengembalikan 401 format AppError dan body invalid mengembalikan 400", async () => {
    const badCreds = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "mitra.singgah@resq.id", password: "wrong" }),
    });
    expect(badCreds.status).toBe(401);
    expect(await badCreds.json()).toEqual({
      message: "Email atau password salah.",
      code: "INVALID_CREDENTIALS",
    });

    const invalidInput = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "invalid", password: "" }),
    });
    expect(invalidInput.status).toBe(400);
    expect((await invalidInput.json()) as { code: string }).toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("GET /me mendukung cookie resq_token maupun Bearer, serta menolak tanpa token (401)", async () => {
    const unauth = await fetch(`${baseUrl}/me`);
    expect(unauth.status).toBe(401);

    const login = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "mitra.singgah@resq.id", password: "password123" }),
    });
    const { token } = (await login.json()) as { token: string };

    const viaCookie = await fetch(`${baseUrl}/me`, {
      headers: { Cookie: `resq_token=${token}` },
    });
    expect(viaCookie.status).toBe(200);
    expect(await viaCookie.json()).toEqual({ user: fakeProfile });

    const viaBearer = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(viaBearer.status).toBe(200);
    expect(await viaBearer.json()).toEqual({ user: fakeProfile });
  });

  it("memprioritaskan cookie yang tidak valid daripada Bearer yang valid", async () => {
    const token = tokenService.sign(new AuthUser(fakeUser).toProps());
    const res = await fetch(`${baseUrl}/me`, {
      headers: { Cookie: "resq_token=invalid", Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: "INVALID_TOKEN" });
  });

  it("POST /logout menghapus cookie resq_token", async () => {
    const res = await fetch(`${baseUrl}/logout`, { method: "POST" });
    const setCookie = res.headers.get("set-cookie") ?? "";

    expect(res.status).toBe(200);
    expect(setCookie).toContain("resq_token=;");
    expect(setCookie).toContain("Expires=Thu, 01 Jan 1970");
    expect(await res.json()).toEqual({ message: "Logout berhasil." });
  });
});
