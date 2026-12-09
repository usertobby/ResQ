import { describe, expect, it } from "bun:test";
import type { IHealthRepository } from "@/domain/health/ports/IHealthRepository";
import { GetSystemHealthUseCase } from "./GetSystemHealthUseCase";

describe("GetSystemHealthUseCase (Strict DI via IHealthRepository)", () => {
  it("mengembalikan HealthStatus dari repository", async () => {
    const fakeRepo: IHealthRepository = {
      getHealth: async () => ({
        status: "ok",
        service: "resq-api",
        database: "connected",
        timestamp: "2026-12-09T10:00:00.000Z",
      }),
    };

    const useCase = new GetSystemHealthUseCase(fakeRepo);
    const result = await useCase.execute();
    expect(result?.status).toBe("ok");
    expect(result?.database).toBe("connected");
  });

  it("mengembalikan null saat backend tidak terjangkau", async () => {
    const fakeRepo: IHealthRepository = { getHealth: async () => null };
    const useCase = new GetSystemHealthUseCase(fakeRepo);
    expect(await useCase.execute()).toBeNull();
  });
});
