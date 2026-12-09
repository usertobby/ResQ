import type { HealthStatus } from "../HealthStatus";

export interface IHealthRepository {
  getHealth(): Promise<HealthStatus | null>;
}
