import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type { KlaimFilters } from "../../domain/klaim/KlaimPangan";

export function buildKlaimWhereClause(
  filters: KlaimFilters,
  actor: AuthUser,
): Prisma.KlaimPanganWhereInput {
  const conditions: Prisma.KlaimPanganWhereInput[] = [];

  if (actor.isMitra()) {
    if (actor.mitraPenerimaId === null) throw AppError.forbidden();
    if (filters.mitraPenerimaId !== undefined && filters.mitraPenerimaId !== actor.mitraPenerimaId) {
      return { id: -1 };
    }
    conditions.push({ mitraPenerimaId: actor.mitraPenerimaId });
  } else if (actor.isDonatur()) {
    if (actor.donaturId === null) throw AppError.forbidden();
    if (filters.donaturId !== undefined && filters.donaturId !== actor.donaturId) {
      return { id: -1 };
    }
    conditions.push({ details: { some: { batch: { donaturId: actor.donaturId } } } });
  }

  if (filters.status) conditions.push({ status: filters.status });
  if (filters.prioritas) conditions.push({ prioritas: filters.prioritas });
  if (filters.mitraPenerimaId !== undefined) {
    conditions.push({ mitraPenerimaId: filters.mitraPenerimaId });
  }
  if (filters.kategoriId !== undefined) {
    conditions.push({ details: { some: { batch: { kategoriId: filters.kategoriId } } } });
  }
  if (filters.donaturId !== undefined) {
    conditions.push({ details: { some: { batch: { donaturId: filters.donaturId } } } });
  }
  if (filters.search) {
    const search = filters.search;
    conditions.push({
      OR: [
        { nomorKlaim: { contains: search, mode: "insensitive" } },
        { catatanKebutuhan: { contains: search, mode: "insensitive" } },
        { mitraPenerima: { nama: { contains: search, mode: "insensitive" } } },
        {
          details: {
            some: {
              batch: {
                OR: [
                  { namaPangan: { contains: search, mode: "insensitive" } },
                  { kodeBatch: { contains: search, mode: "insensitive" } },
                ],
              },
            },
          },
        },
      ],
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}
