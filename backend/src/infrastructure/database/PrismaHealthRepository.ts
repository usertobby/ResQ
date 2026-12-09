import type { PrismaClient } from "@prisma/client";
import type { IHealthRepository } from "../../domain/health/ports/IHealthRepository";

export class PrismaHealthRepository implements IHealthRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async ping(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
