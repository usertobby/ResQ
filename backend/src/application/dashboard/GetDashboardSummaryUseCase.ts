import type { AuthUser } from "../../domain/auth/AuthUser";
import type { DashboardSummary } from "../../domain/dashboard/DashboardSummary";
import type { IDashboardRepository } from "../../domain/dashboard/ports/IDashboardRepository";
import { AppError } from "../../domain/errors/AppError";
import type { IUseCase } from "../common/IUseCase";
import { parseKlaimFilters } from "../klaim/KlaimFilterQuery";

export class GetDashboardSummaryUseCase
  implements IUseCase<{ query: unknown; actor: AuthUser }, DashboardSummary>
{
  constructor(private readonly repository: IDashboardRepository) {}

  async execute({
    query,
    actor,
  }: {
    query: unknown;
    actor: AuthUser;
  }): Promise<DashboardSummary> {
    if (actor.isMitra() && actor.mitraPenerimaId === null) throw AppError.forbidden();
    if (actor.isDonatur() && actor.donaturId === null) throw AppError.forbidden();

    return this.repository.getSummary(parseKlaimFilters(query), actor);
  }
}
