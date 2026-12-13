import type { BatchFilters, BatchInput, BatchOptions, BatchPangan, KriteriaKelayakan, QcInput } from "../PanganTypes";

export interface IBatchRepository {
  list(filters: BatchFilters): Promise<BatchPangan[]>;
  create(input: BatchInput): Promise<BatchPangan>;
  update(id: number, input: BatchInput): Promise<BatchPangan>;
  delete(id: number): Promise<void>;
  getOptions(): Promise<BatchOptions>;
  getKriteria(): Promise<KriteriaKelayakan[]>;
  upsertQc(id: number, checks: QcInput[], qcRevision: number): Promise<BatchPangan>;
}
