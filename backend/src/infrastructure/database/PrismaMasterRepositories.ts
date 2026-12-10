import type { PrismaClient } from "@prisma/client";
import type { IKriteriaKelayakanRepository } from "../../domain/pangan/ports/IKriteriaKelayakanRepository";

export class PrismaKriteriaKelayakanRepository implements IKriteriaKelayakanRepository {
  constructor(private readonly prisma: PrismaClient) {}

  list() {
    return this.prisma.kriteriaKelayakan.findMany({ orderBy: { id: "asc" } });
  }
}
