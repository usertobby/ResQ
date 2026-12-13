import type { DashboardFilters, DashboardSummary } from "@/domain/klaim/KlaimTypes";

export interface IDashboardRepository {
  getSummary(filters: DashboardFilters): Promise<DashboardSummary>;
}
