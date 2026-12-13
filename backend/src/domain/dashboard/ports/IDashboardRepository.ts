import type { AuthUser } from "../../auth/AuthUser";
import type { KlaimFilters } from "../../klaim/KlaimPangan";
import type { DashboardSummary } from "../DashboardSummary";

export interface IDashboardRepository {
  getSummary(filters: KlaimFilters, actor: AuthUser): Promise<DashboardSummary>;
}
