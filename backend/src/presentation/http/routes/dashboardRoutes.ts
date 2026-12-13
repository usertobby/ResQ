import { Router } from "express";
import type { DashboardController } from "../controllers/DashboardController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";

export function createDashboardRouter(controller: DashboardController, auth: AuthMiddleware): Router {
  const router = Router();

  router.use(auth.authenticate);
  router.get("/summary", controller.summary);

  return router;
}
