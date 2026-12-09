import { Router } from "express";
import type { HealthController } from "../controllers/HealthController";
import { createHealthRouter } from "./healthRoutes";

export interface ApiControllers {
  healthController: HealthController;
}

export function createApiRouter(controllers: ApiControllers): Router {
  const router = Router();

  router.use("/health", createHealthRouter(controllers.healthController));

  // Mount modul fitur berikutnya sesuai backend/PRD.md:
  // /auth, /options, /kriteria-kelayakan, /kategori-pangan,
  // /donatur, /mitra-penerima, /batch-pangan, /klaim, /dashboard

  return router;
}
