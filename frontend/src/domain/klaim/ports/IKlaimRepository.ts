import type {
  CreateKlaimInput,
  KlaimDetail,
  KlaimListQuery,
  KlaimListResult,
  ReleaseOverdueResult,
} from "../KlaimContracts";
import type { KlaimPangan } from "../KlaimTypes";

export interface IKlaimRepository {
  list(query: KlaimListQuery): Promise<KlaimListResult>;
  getById(id: number): Promise<KlaimDetail>;
  create(input: CreateKlaimInput): Promise<KlaimPangan>;
  verify(id: number): Promise<KlaimDetail>;
  approve(id: number): Promise<KlaimDetail>;
  reject(id: number, alasan: string): Promise<KlaimDetail>;
  pickup(id: number): Promise<KlaimDetail>;
  cancel(id: number, alasan: string): Promise<KlaimDetail>;
  releaseOverdue(): Promise<ReleaseOverdueResult>;
}
