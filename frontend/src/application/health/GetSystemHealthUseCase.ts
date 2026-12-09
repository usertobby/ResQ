import type { HealthStatus } from "@/domain/health/HealthStatus";
import type { IHealthRepository } from "@/domain/health/ports/IHealthRepository";
import type { IUseCase } from "../common/IUseCase";

export class GetSystemHealthUseCase implements IUseCase<void, HealthStatus | null> {
  constructor(private readonly healthRepo: IHealthRepository) {}

  execute(): Promise<HealthStatus | null> {
    return this.healthRepo.getHealth();
  }
}
