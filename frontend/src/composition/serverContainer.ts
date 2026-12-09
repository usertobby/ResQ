import { GetSystemHealthUseCase } from "@/application/health/GetSystemHealthUseCase";
import { INTERNAL_API_URL } from "@/infrastructure/config/env";
import { ServerFetchHttpClient } from "@/infrastructure/http/ServerFetchHttpClient";
import { HttpHealthRepository } from "@/infrastructure/repositories/HttpHealthRepository";

// Server Composition Root (khusus Server Components / Route Handlers)
export function createServerContainer() {
  const httpClient = new ServerFetchHttpClient(INTERNAL_API_URL);
  const healthRepository = new HttpHealthRepository(httpClient);

  return {
    useCases: {
      getSystemHealth: new GetSystemHealthUseCase(healthRepository),
    },
  };
}
