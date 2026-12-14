import { z } from "zod";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import {
  detailSetaraPorsi,
  KLAIM_SORT_FIELDS,
  SORT_ORDERS,
  type KlaimRecord,
  type PaginationMeta,
} from "../../domain/klaim/KlaimPangan";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import { idParameter } from "../common/InputValidation";
import type { IUseCase } from "../common/IUseCase";
import { emptyToUndefined, klaimFilterSchema } from "./KlaimFilterQuery";

const limitParameter = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(1).max(50));

const klaimListQuery = klaimFilterSchema.extend({
  sortBy: emptyToUndefined(z.enum(KLAIM_SORT_FIELDS)).transform((value) => value ?? "createdAt"),
  sortOrder: emptyToUndefined(z.enum(SORT_ORDERS)).transform((value) => value ?? "desc"),
  page: emptyToUndefined(idParameter).transform((value) => value ?? 1),
  limit: emptyToUndefined(limitParameter).transform((value) => value ?? 10),
});

export interface KlaimListItem extends KlaimRecord {
  totalPorsi: number;
  totalUnit: number;
}

export interface KlaimListOutput {
  data: KlaimListItem[];
  meta: PaginationMeta;
}

export class ListKlaimUseCase
  implements IUseCase<{ query: unknown; actor: AuthUser }, KlaimListOutput>
{
  constructor(private readonly repository: IKlaimRepository) {}

  async execute({
    query,
    actor,
  }: {
    query: unknown;
    actor: AuthUser;
  }): Promise<KlaimListOutput> {
    if (actor.isMitra() && actor.mitraPenerimaId === null) throw AppError.forbidden();
    if (actor.isDonatur() && actor.donaturId === null) throw AppError.forbidden();

    const parsed = klaimListQuery.parse(query);
    const { items, total } = await this.repository.list(parsed, actor);

    return {
      data: items.map((item) => ({
        ...item,
        totalPorsi: item.details.reduce((sum, detail) => sum + detailSetaraPorsi(detail), 0),
        totalUnit: item.details.reduce((sum, detail) => sum + detail.jumlahPorsi, 0),
      })),
      meta: {
        total,
        page: parsed.page,
        limit: parsed.limit,
        totalPages: Math.ceil(total / parsed.limit),
      },
    };
  }
}
