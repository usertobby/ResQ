import type { IUseCase } from "@/application/common/IUseCase";
import type { IMasterRepository } from "@/domain/master/ports/IMasterRepository";

export class ListMasterUseCase<T extends { id: number }> implements IUseCase<void, T[]> {
  constructor(private readonly repository: IMasterRepository<T>) {}
  execute(): Promise<T[]> { return this.repository.list(); }
}

export class CreateMasterUseCase<T extends { id: number }> implements IUseCase<Omit<T, "id">, T> {
  constructor(private readonly repository: IMasterRepository<T>) {}
  execute(input: Omit<T, "id">): Promise<T> { return this.repository.create(input); }
}

export class UpdateMasterUseCase<T extends { id: number }> implements IUseCase<{ id: number; input: Omit<T, "id"> }, T> {
  constructor(private readonly repository: IMasterRepository<T>) {}
  execute({ id, input }: { id: number; input: Omit<T, "id"> }): Promise<T> {
    return this.repository.update(id, input);
  }
}

export class DeleteMasterUseCase<T extends { id: number }> implements IUseCase<number, void> {
  constructor(private readonly repository: IMasterRepository<T>) {}
  execute(id: number): Promise<void> { return this.repository.delete(id); }
}
