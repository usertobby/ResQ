import { Router } from "express";
import type { BatchPanganController } from "../controllers/BatchPanganController";
import type { HealthController } from "../controllers/HealthController";
import type { KlaimController } from "../controllers/KlaimController";
import type { MasterController } from "../controllers/MasterController";
import type { OptionsController } from "../controllers/OptionsController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";
import { createBatchPanganRouter } from "./batchPanganRoutes";
import { createHealthRouter } from "./healthRoutes";
import { createKlaimRouter } from "./klaimRoutes";
import { createMasterRouter } from "./masterRoutes";

export interface ApiControllers {
  healthController: HealthController;
  optionsController: OptionsController;
  kategoriController: MasterController;
  donaturController: MasterController;
  mitraController: MasterController;
  batchPanganController: BatchPanganController;
  klaimController: KlaimController;
}

export function createApiRouter(controllers: ApiControllers, auth: AuthMiddleware): Router {
  const router = Router();

  router.use("/health", createHealthRouter(controllers.healthController));
  router.get("/options/klaim", auth.authenticate, controllers.optionsController.klaim);
  router.get("/kriteria-kelayakan", auth.authenticate, controllers.optionsController.kriteria);
  router.use("/kategori-pangan", createMasterRouter(controllers.kategoriController, auth));
  router.use("/donatur", createMasterRouter(controllers.donaturController, auth));
  router.use("/mitra-penerima", createMasterRouter(controllers.mitraController, auth));
  router.use("/batch-pangan", createBatchPanganRouter(controllers.batchPanganController, auth));
  router.use("/klaim", createKlaimRouter(controllers.klaimController, auth));

  return router;
}
