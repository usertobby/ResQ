import type { IDashboardRepository } from "@/domain/dashboard/ports/IDashboardRepository";
import type { DashboardFilters, DashboardSummary } from "@/domain/klaim/KlaimTypes";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";

export class HttpDashboardRepository implements IDashboardRepository {
  constructor(private readonly http: IHttpClient) {}

  getSummary(filters: DashboardFilters): Promise<DashboardSummary> {
    const query = new URLSearchParams();
    if (filters.search) query.set("search", filters.search);
    if (filters.status) query.set("status", filters.status);
    if (filters.prioritas) query.set("prioritas", filters.prioritas);
    if (filters.mitraPenerimaId) query.set("mitraPenerimaId", String(filters.mitraPenerimaId));
    if (filters.kategoriId) query.set("kategoriId", String(filters.kategoriId));
    if (filters.donaturId) query.set("donaturId", String(filters.donaturId));

    return this.http.request<DashboardSummary>(
      `/dashboard/summary${query.size > 0 ? `?${query}` : ""}`,
      { method: "GET" },
    );
  }
}
