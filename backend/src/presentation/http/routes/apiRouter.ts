import { Router } from "express";
import type { HealthController } from "../controllers/HealthController";
import type { OptionsController } from "../controllers/OptionsController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";
import { createHealthRouter } from "./healthRoutes";

export interface ApiControllers {
  healthController: HealthController;
  optionsController: OptionsController;
}

export function createApiRouter(controllers: ApiControllers, auth: AuthMiddleware): Router {
  const router = Router();

  router.use("/health", createHealthRouter(controllers.healthController));
  router.get("/options/klaim", auth.authenticate, controllers.optionsController.klaim);
  router.get("/kriteria-kelayakan", auth.authenticate, controllers.optionsController.kriteria);

  return router;
}
