import type { IUseCase } from "@/application/common/IUseCase";
import type { KlaimListQuery, KlaimListResult } from "@/domain/klaim/KlaimContracts";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";

export const KLAIM_PAGE_LIMIT = 10;

export class ListKlaimUseCase implements IUseCase<KlaimListQuery, KlaimListResult> {
  constructor(private readonly repository: IKlaimRepository) {}

  execute(query: KlaimListQuery): Promise<KlaimListResult> {
    const page = query.page && query.page > 0 ? Math.floor(query.page) : 1;
    return this.repository.list({ ...query, page, limit: query.limit ?? KLAIM_PAGE_LIMIT });
  }
}
