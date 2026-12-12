import type { BatchFilters, BatchInput, BatchOptions, BatchPangan } from "../PanganTypes";

export interface IBatchRepository {
  list(filters: BatchFilters): Promise<BatchPangan[]>;
  create(input: BatchInput): Promise<BatchPangan>;
  update(id: number, input: BatchInput): Promise<BatchPangan>;
  delete(id: number): Promise<void>;
  getOptions(): Promise<BatchOptions>;
}
