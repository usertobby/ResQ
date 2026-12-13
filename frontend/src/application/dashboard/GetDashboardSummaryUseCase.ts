import type { IUseCase } from "@/application/common/IUseCase";
import type { IDashboardRepository } from "@/domain/dashboard/ports/IDashboardRepository";
import type { DashboardFilters, DashboardSummary } from "@/domain/klaim/KlaimTypes";

export class GetDashboardSummaryUseCase
  implements IUseCase<DashboardFilters, DashboardSummary>
{
  constructor(private readonly repository: IDashboardRepository) {}

  execute(filters: DashboardFilters = {}): Promise<DashboardSummary> {
    return this.repository.getSummary(filters);
  }
}
