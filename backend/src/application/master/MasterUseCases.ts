import { z } from "zod";
import { AppError } from "../../domain/errors/AppError";
import type { IMasterRepository } from "../../domain/master/ports/IMasterRepository";
import { idParameter, positiveInt, requiredText } from "../common/InputValidation";
import type { IUseCase } from "../common/IUseCase";

export const kategoriInput = z.object({
  kode: requiredText,
  nama: requiredText,
  deskripsi: requiredText,
});

export const donaturInput = z.object({
  kodeDonatur: requiredText,
  nama: requiredText,
  jenisUsaha: requiredText,
  alamat: requiredText,
  kontak: requiredText,
});

export const mitraInput = z.object({
  kodeMitra: requiredText,
  nama: requiredText,
  kota: requiredText,
  jumlahPenerimaManfaat: positiveInt,
  kuotaHarianPorsi: positiveInt,
});

export class ListMasterUseCase<T extends { id: number }> implements IUseCase<void, T[]> {
  constructor(private readonly repository: IMasterRepository<T>) {}

  execute(): Promise<T[]> {
    return this.repository.list();
  }
}

export class GetMasterUseCase<T extends { id: number }> implements IUseCase<unknown, T> {
  constructor(private readonly repository: IMasterRepository<T>) {}

  async execute(rawId: unknown): Promise<T> {
    const record = await this.repository.findById(idParameter.parse(rawId));
    if (!record) throw AppError.notFound();
    return record;
  }
}

export class CreateMasterUseCase<T extends { id: number }> implements IUseCase<unknown, T> {
  constructor(
    private readonly repository: IMasterRepository<T>,
    private readonly schema: z.ZodType<Omit<T, "id">>,
  ) {}

  async execute(body: unknown): Promise<T> {
    return this.repository.create(this.schema.parse(body));
  }
}

export class UpdateMasterUseCase<T extends { id: number }>
  implements IUseCase<{ id: unknown; body: unknown }, T>
{
  constructor(
    private readonly repository: IMasterRepository<T>,
    private readonly schema: z.ZodType<Omit<T, "id">>,
  ) {}

  async execute({ id, body }: { id: unknown; body: unknown }): Promise<T> {
    return this.repository.update(idParameter.parse(id), this.schema.parse(body));
  }
}

export class DeleteMasterUseCase<T extends { id: number }> implements IUseCase<unknown, void> {
  constructor(private readonly repository: IMasterRepository<T>) {}

  async execute(id: unknown): Promise<void> {
    await this.repository.delete(idParameter.parse(id));
  }
}
