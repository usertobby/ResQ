import type { AuthUser } from "../../auth/AuthUser";
import type {
  CreateKlaimData,
  KlaimDetailRecord,
  KlaimListQuery,
  KlaimRecord,
} from "../KlaimPangan";

export interface IKlaimRepository {
  list(query: KlaimListQuery, actor: AuthUser): Promise<{ items: KlaimRecord[]; total: number }>;
  findById(id: number): Promise<KlaimDetailRecord | null>;
  getUsedQuotaToday(mitraPenerimaId: number, now?: Date): Promise<number>;
  create(data: CreateKlaimData): Promise<KlaimDetailRecord>;
}
