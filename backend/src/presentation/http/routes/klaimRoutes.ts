import { Router } from "express";
import type { KlaimController } from "../controllers/KlaimController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";

export function createKlaimRouter(controller: KlaimController, auth: AuthMiddleware): Router {
  const router = Router();
  const adminOnly = auth.authorize("ADMIN_FOODBANK");

  router.use(auth.authenticate);
  router.get("/", controller.list);
  router.post("/release-overdue", adminOnly, controller.releaseOverdue);
  router.get("/:id", controller.detail);
  router.post("/", auth.authorize("ADMIN_FOODBANK", "MITRA_PENERIMA"), controller.create);
  router.patch("/:id/verifikasi", adminOnly, controller.verifikasi);
  router.patch("/:id/setujui", adminOnly, controller.setujui);
  router.patch("/:id/tolak", adminOnly, controller.tolak);
  router.patch("/:id/ambil", auth.authorize("ADMIN_FOODBANK", "MITRA_PENERIMA"), controller.ambil);
  router.patch(
    "/:id/batalkan",
    auth.authorize("ADMIN_FOODBANK", "MITRA_PENERIMA"),
    controller.batalkan,
  );

  return router;
}
