import type { PrismaClient } from "@prisma/client";
import type {
  IUserRepository,
  UserProfile,
  UserWithPassword,
} from "../../domain/auth/ports/IUserRepository";

const baseUserSelect = {
  id: true,
  nama: true,
  email: true,
  role: true,
  donaturId: true,
  mitraPenerimaId: true,
} as const;

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByEmail(email: string): Promise<UserWithPassword | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { ...baseUserSelect, passwordHash: true },
    });
  }

  findById(id: number): Promise<UserProfile | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { ...baseUserSelect, donatur: true, mitraPenerima: true },
    });
  }
}
