import type { AuthUser } from "../../auth/AuthUser";
import type { BatchFilters, BatchInput, BatchPangan, QcSubmission } from "../BatchPangan";

export interface IBatchPanganRepository {
  list(filters: Pick<BatchFilters, "search" | "kategoriId" | "donaturId">): Promise<BatchPangan[]>;
  findById(id: number): Promise<BatchPangan | null>;
  create(data: BatchInput): Promise<BatchPangan>;
  update(id: number, data: BatchInput, actor: AuthUser): Promise<BatchPangan>;
  delete(id: number, actor: AuthUser): Promise<void>;
  upsertQc(id: number, qc: QcSubmission, diperiksaOlehId: number, qcRevision: number): Promise<BatchPangan>;
}
