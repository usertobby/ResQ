import { describe, expect, it, mock } from "bun:test";
import { ZodError } from "zod";
import { AuthUser } from "../../domain/auth/AuthUser";
import type { IPasswordHasher } from "../../domain/auth/ports/IPasswordHasher";
import type { ITokenService } from "../../domain/auth/ports/ITokenService";
import type {
  IUserRepository,
  UserProfile,
  UserWithPassword,
} from "../../domain/auth/ports/IUserRepository";
import { AppError } from "../../domain/errors/AppError";
import { GetMeUseCase } from "./GetMeUseCase";
import { LoginUseCase } from "./LoginUseCase";

const storedUser: UserWithPassword = {
  id: 2,
  nama: "Sinta Dewi (Bakery Nusantara)",
  email: "donatur.bakery@resq.id",
  role: "DONATUR",
  donaturId: 1,
  mitraPenerimaId: null,
  passwordHash: "hashed:password123",
};

const userProfile: UserProfile = {
  id: 2,
  nama: storedUser.nama,
  email: storedUser.email,
  role: storedUser.role,
  donaturId: 1,
  mitraPenerimaId: null,
  donatur: {
    id: 1,
    kodeDonatur: "DNR-001",
    nama: "Bakery Nusantara Surabaya",
    jenisUsaha: "Bakery",
    alamat: "Jl. Raya Darmo No. 45, Surabaya",
    kontak: "031-5678901",
  },
  mitraPenerima: null,
};

function fakeDeps(overrides?: { user?: UserWithPassword | null; profile?: UserProfile | null }) {
  const userRepository = {
    findByEmail: mock(async () => (overrides && "user" in overrides ? overrides.user! : storedUser)),
    findById: mock(async () => (overrides && "profile" in overrides ? overrides.profile! : userProfile)),
  } satisfies IUserRepository;

  const passwordHasher = {
    hash: mock(async (plain: string) => `hashed:${plain}`),
    compare: mock(async (plain: string, hashed: string) => `hashed:${plain}` === hashed),
  } satisfies IPasswordHasher;

  const tokenService = {
    sign: mock((payload) => `jwt:${payload.id}:${payload.role}`),
    verify: mock((token) => {
      void token;
      return new AuthUser(storedUser);
    }),
  } satisfies ITokenService;

  return { userRepository, passwordHasher, tokenService };
}

describe("LoginUseCase", () => {
  it("menormalkan email, memverifikasi password, dan mengembalikan token serta user tanpa passwordHash", async () => {
    const { userRepository, passwordHasher, tokenService } = fakeDeps();
    const useCase = new LoginUseCase(userRepository, passwordHasher, tokenService);

    const result = await useCase.execute({
      email: "  Donatur.Bakery@ResQ.id ",
      password: "password123",
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith("donatur.bakery@resq.id");
    expect(passwordHasher.compare).toHaveBeenCalledWith("password123", storedUser.passwordHash);
    expect(tokenService.sign).toHaveBeenCalledWith({
      id: 2,
      nama: storedUser.nama,
      email: storedUser.email,
      role: "DONATUR",
      donaturId: 1,
      mitraPenerimaId: null,
    });
    expect(result).toEqual({
      token: "jwt:2:DONATUR",
      user: {
        id: 2,
        nama: storedUser.nama,
        email: storedUser.email,
        role: "DONATUR",
        donaturId: 1,
        mitraPenerimaId: null,
      },
    });
    expect("passwordHash" in result.user).toBe(false);
  });

  it("menolak input email atau password tidak valid dengan ZodError sebelum menyentuh repository", async () => {
    const { userRepository, passwordHasher, tokenService } = fakeDeps();
    const useCase = new LoginUseCase(userRepository, passwordHasher, tokenService);

    await expect(useCase.execute({ email: "bukan-email", password: "" })).rejects.toBeInstanceOf(ZodError);
    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it("menolak email tidak terdaftar atau password salah dengan 401 AppError", async () => {
    const missing = fakeDeps({ user: null });
    await expect(
      new LoginUseCase(missing.userRepository, missing.passwordHasher, missing.tokenService).execute({
        email: "nobody@resq.id",
        password: "password123",
      }),
    ).rejects.toEqual(AppError.unauthorized("Email atau password salah.", "INVALID_CREDENTIALS"));
    expect(missing.passwordHasher.compare).not.toHaveBeenCalled();

    const wrongPass = fakeDeps();
    await expect(
      new LoginUseCase(wrongPass.userRepository, wrongPass.passwordHasher, wrongPass.tokenService).execute({
        email: storedUser.email,
        password: "salah",
      }),
    ).rejects.toEqual(AppError.unauthorized("Email atau password salah.", "INVALID_CREDENTIALS"));
    expect(wrongPass.tokenService.sign).not.toHaveBeenCalled();
  });
});

describe("GetMeUseCase", () => {
  it("mengembalikan profil user beserta relasi donatur atau mitraPenerima", async () => {
    const { userRepository } = fakeDeps();
    const actor = new AuthUser(storedUser);

    const profile = await new GetMeUseCase(userRepository).execute(actor);
    expect(userRepository.findById).toHaveBeenCalledWith(actor.id);
    expect(profile).toEqual(userProfile);
  });

  it("menolak sesi jika user tidak ditemukan dengan 401 AppError", async () => {
    const { userRepository } = fakeDeps({ profile: null });
    const actor = new AuthUser(storedUser);

    await expect(new GetMeUseCase(userRepository).execute(actor)).rejects.toEqual(
      AppError.unauthorized("Sesi pengguna tidak ditemukan.", "USER_NOT_FOUND"),
    );
  });
});
