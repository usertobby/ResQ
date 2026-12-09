import type { IHealthRepository } from "../../domain/health/ports/IHealthRepository";
import type { IUseCase } from "../common/IUseCase";

export interface HealthOutput {
  status: "ok" | "degraded";
  service: string;
  database: "connected" | "disconnected";
  timestamp: string;
}

export class GetHealthUseCase implements IUseCase<void, HealthOutput> {
  constructor(private readonly healthRepo: IHealthRepository) {}

  async execute(): Promise<HealthOutput> {
    const isConnected = await this.healthRepo.ping();
    return {
      status: isConnected ? "ok" : "degraded",
      service: "resq-api",
      database: isConnected ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    };
  }
}
