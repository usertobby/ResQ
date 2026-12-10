import { Router } from "express";
import type { BatchPanganController } from "../controllers/BatchPanganController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";

export function createBatchPanganRouter(controller: BatchPanganController, auth: AuthMiddleware): Router {
  const router = Router();
  const writeBatch = auth.authorize("ADMIN_FOODBANK", "DONATUR");

  router.use(auth.authenticate);
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  router.post("/", writeBatch, controller.create);
  router.put("/:id", writeBatch, controller.update);
  router.delete("/:id", writeBatch, controller.remove);
  router.put("/:id/qc", auth.authorize("ADMIN_FOODBANK"), controller.upsertQc);

  return router;
}
