import { Router } from "express";
import type { HealthController } from "../controllers/HealthController";
import type { MasterController } from "../controllers/MasterController";
import type { OptionsController } from "../controllers/OptionsController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";
import { createHealthRouter } from "./healthRoutes";
import { createMasterRouter } from "./masterRoutes";

export interface ApiControllers {
  healthController: HealthController;
  optionsController: OptionsController;
  kategoriController: MasterController;
  donaturController: MasterController;
  mitraController: MasterController;
}

export function createApiRouter(controllers: ApiControllers, auth: AuthMiddleware): Router {
  const router = Router();

  router.use("/health", createHealthRouter(controllers.healthController));
  router.get("/options/klaim", auth.authenticate, controllers.optionsController.klaim);
  router.get("/kriteria-kelayakan", auth.authenticate, controllers.optionsController.kriteria);
  router.use("/kategori-pangan", createMasterRouter(controllers.kategoriController, auth));
  router.use("/donatur", createMasterRouter(controllers.donaturController, auth));
  router.use("/mitra-penerima", createMasterRouter(controllers.mitraController, auth));

  return router;
}
