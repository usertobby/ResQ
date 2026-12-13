import type { PrismaClient } from "@prisma/client";
import { AppError } from "../../domain/errors/AppError";
import type { Donatur, KategoriPangan, MitraPenerima } from "../../domain/master/MasterData";
import type {
  IDonaturRepository,
  IKategoriPanganRepository,
  IMitraPenerimaRepository,
} from "../../domain/master/ports/IMasterRepository";
import type { IKriteriaKelayakanRepository } from "../../domain/pangan/ports/IKriteriaKelayakanRepository";

// Callers lock the parent before checking dependencies to serialize concurrent FK inserts.
function assertUnreferenced(counts: Record<string, number>): void {
  if (Object.values(counts).some((count) => count > 0)) {
    throw AppError.conflict(
      "Data tidak dapat dihapus karena masih terhubung dengan data lain.",
      "FOREIGN_KEY_CONSTRAINT",
    );
  }
}

export class PrismaKategoriPanganRepository implements IKategoriPanganRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list() {
    return this.prisma.kategoriPangan.findMany({ orderBy: { id: "asc" } });
  }

  findById(id: number) {
    return this.prisma.kategoriPangan.findUnique({ where: { id } });
  }

  create(data: Omit<KategoriPangan, "id">) {
    return this.prisma.kategoriPangan.create({ data });
  }

  update(id: number, data: Omit<KategoriPangan, "id">) {
    return this.prisma.kategoriPangan.update({ where: { id }, data });
  }

  async delete(id: number) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "KategoriPangan" WHERE "id" = ${id} FOR UPDATE`;
      const { _count } = await tx.kategoriPangan.findUniqueOrThrow({
        where: { id },
        select: { _count: { select: { batches: true } } },
      });
      assertUnreferenced(_count);
      await tx.kategoriPangan.delete({ where: { id } });
    });
  }
}

export class PrismaDonaturRepository implements IDonaturRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list() {
    return this.prisma.donatur.findMany({ orderBy: { id: "asc" } });
  }

  findById(id: number) {
    return this.prisma.donatur.findUnique({ where: { id } });
  }

  create(data: Omit<Donatur, "id">) {
    return this.prisma.donatur.create({ data });
  }

  update(id: number, data: Omit<Donatur, "id">) {
    return this.prisma.donatur.update({ where: { id }, data });
  }

  async delete(id: number) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Donatur" WHERE "id" = ${id} FOR UPDATE`;
      const { _count } = await tx.donatur.findUniqueOrThrow({
        where: { id },
        select: { _count: { select: { users: true, batches: true } } },
      });
      assertUnreferenced(_count);
      await tx.donatur.delete({ where: { id } });
    });
  }
}

export class PrismaMitraPenerimaRepository implements IMitraPenerimaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list() {
    return this.prisma.mitraPenerima.findMany({ orderBy: { id: "asc" } });
  }

  findById(id: number) {
    return this.prisma.mitraPenerima.findUnique({ where: { id } });
  }

  create(data: Omit<MitraPenerima, "id">) {
    return this.prisma.mitraPenerima.create({ data });
  }

  update(id: number, data: Omit<MitraPenerima, "id">) {
    return this.prisma.mitraPenerima.update({ where: { id }, data });
  }

  async delete(id: number) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "MitraPenerima" WHERE "id" = ${id} FOR UPDATE`;
      const { _count } = await tx.mitraPenerima.findUniqueOrThrow({
        where: { id },
        select: { _count: { select: { users: true, klaims: true } } },
      });
      assertUnreferenced(_count);
      await tx.mitraPenerima.delete({ where: { id } });
    });
  }
}

export class PrismaKriteriaKelayakanRepository implements IKriteriaKelayakanRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list() {
    return this.prisma.kriteriaKelayakan.findMany({ orderBy: { id: "asc" } });
  }
}
