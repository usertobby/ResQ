import type { BatchFilters, BatchInput, BatchPangan, QcSubmission } from "../PanganTypes";

export interface IBatchRepository {
  list(filters: BatchFilters): Promise<BatchPangan[]>;
  create(input: BatchInput): Promise<BatchPangan>;
  update(id: number, input: BatchInput): Promise<BatchPangan>;
  delete(id: number): Promise<void>;
  upsertQc(id: number, qc: QcSubmission, qcRevision: number): Promise<BatchPangan>;
}
