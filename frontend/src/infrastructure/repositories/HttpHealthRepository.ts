import type { HealthStatus } from "@/domain/health/HealthStatus";
import type { IHealthRepository } from "@/domain/health/ports/IHealthRepository";
import type { IHttpClient } from "../http/IHttpClient";

export class HttpHealthRepository implements IHealthRepository {
  constructor(private readonly http: IHttpClient) {}

  async getHealth(): Promise<HealthStatus | null> {
    try {
      return await this.http.request<HealthStatus>("/health", { method: "GET" });
    } catch {
      return null;
    }
  }
}
