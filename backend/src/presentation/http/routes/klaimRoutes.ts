import { Router } from "express";
import type { KlaimController } from "../controllers/KlaimController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";

export function createKlaimRouter(controller: KlaimController, auth: AuthMiddleware): Router {
  const router = Router();

  router.use(auth.authenticate);
  router.get("/", controller.list);
  router.get("/:id", controller.detail);
  router.post("/", auth.authorize("ADMIN_FOODBANK", "MITRA_PENERIMA"), controller.create);

  return router;
}
