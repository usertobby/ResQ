import { describe, expect, it } from "bun:test";
import type { IHealthRepository } from "../../domain/health/ports/IHealthRepository";
import { GetHealthUseCase } from "./GetHealthUseCase";

describe("GetHealthUseCase (Strict DI via IHealthRepository)", () => {
  it("mengembalikan ok saat repository database terhubung", async () => {
    const fakeRepo: IHealthRepository = { ping: async () => true };
    const useCase = new GetHealthUseCase(fakeRepo);
    const result = await useCase.execute();

    expect(result.status).toBe("ok");
    expect(result.database).toBe("connected");
    expect(result.service).toBe("resq-api");
  });

  it("mengembalikan degraded saat repository database gagal", async () => {
    const fakeRepo: IHealthRepository = { ping: async () => false };
    const useCase = new GetHealthUseCase(fakeRepo);
    const result = await useCase.execute();

    expect(result.status).toBe("degraded");
    expect(result.database).toBe("disconnected");
  });
});
