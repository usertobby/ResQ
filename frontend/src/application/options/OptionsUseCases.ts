import type { IUseCase } from "@/application/common/IUseCase";
import type { SelectOption } from "@/domain/common/CommonTypes";
import type { IMasterRepository } from "@/domain/master/ports/IMasterRepository";
import type { IOptionsRepository } from "@/domain/options/ports/IOptionsRepository";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import type { KriteriaKelayakan } from "@/domain/pangan/PanganTypes";

export class GetKlaimOptionsUseCase implements IUseCase<void, KlaimOptions> {
  constructor(private readonly repository: IOptionsRepository) {}

  execute(): Promise<KlaimOptions> {
    return this.repository.getKlaimOptions();
  }
}

export class GetKriteriaKelayakanUseCase implements IUseCase<void, KriteriaKelayakan[]> {
  constructor(private readonly repository: IOptionsRepository) {}

  execute(): Promise<KriteriaKelayakan[]> {
    return this.repository.getKriteriaKelayakan();
  }
}

export class GetMasterSelectOptionsUseCase<T extends { id: number; nama: string }>
  implements IUseCase<void, SelectOption[]>
{
  constructor(private readonly repository: IMasterRepository<T>) {}

  async execute(): Promise<SelectOption[]> {
    const rows = await this.repository.list();
    return rows.map((row) => ({ value: String(row.id), label: row.nama }));
  }
}
