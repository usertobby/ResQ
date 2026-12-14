import type { IUseCase } from "@/application/common/IUseCase";
import type { BatchFilters, BatchInput, BatchPangan, QcInput } from "@/domain/pangan/PanganTypes";
import type { IBatchRepository } from "@/domain/pangan/ports/IBatchRepository";

export class ListBatchUseCase implements IUseCase<BatchFilters, BatchPangan[]> {
  constructor(private readonly repository: IBatchRepository) {}
  execute(filters: BatchFilters): Promise<BatchPangan[]> { return this.repository.list(filters); }
}

export class CreateBatchUseCase implements IUseCase<BatchInput, BatchPangan> {
  constructor(private readonly repository: IBatchRepository) {}
  execute(input: BatchInput): Promise<BatchPangan> { return this.repository.create(input); }
}

export class UpdateBatchUseCase implements IUseCase<{ id: number; input: BatchInput }, BatchPangan> {
  constructor(private readonly repository: IBatchRepository) {}
  execute({ id, input }: { id: number; input: BatchInput }): Promise<BatchPangan> {
    return this.repository.update(id, input);
  }
}

export class DeleteBatchUseCase implements IUseCase<number, void> {
  constructor(private readonly repository: IBatchRepository) {}
  execute(id: number): Promise<void> { return this.repository.delete(id); }
}

export class UpsertBatchQcUseCase implements IUseCase<{ id: number; checks: QcInput[]; qcRevision: number }, BatchPangan> {
  constructor(private readonly repository: IBatchRepository) {}
  execute(input: { id: number; checks: QcInput[]; qcRevision: number }): Promise<BatchPangan> {
    return this.repository.upsertQc(input.id, input.checks, input.qcRevision);
  }
}
