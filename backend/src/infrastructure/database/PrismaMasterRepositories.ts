import type { PrismaClient } from "@prisma/client";
import { AppError } from "../../domain/errors/AppError";
import type { KategoriPangan } from "../../domain/master/MasterData";
import type {
  IKategoriPanganRepository,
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

export class PrismaKriteriaKelayakanRepository implements IKriteriaKelayakanRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list() {
    return this.prisma.kriteriaKelayakan.findMany({ orderBy: { id: "asc" } });
  }
}
