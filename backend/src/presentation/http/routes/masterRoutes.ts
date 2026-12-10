import { Router } from "express";
import type { MasterController } from "../controllers/MasterController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";

export function createMasterRouter(controller: MasterController, auth: AuthMiddleware): Router {
  const router = Router();
  const adminOnly = auth.authorize("ADMIN_FOODBANK");

  router.use(auth.authenticate);
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  router.post("/", adminOnly, controller.create);
  router.put("/:id", adminOnly, controller.update);
  router.delete("/:id", adminOnly, controller.remove);

  return router;
}
