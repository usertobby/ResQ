import { Router } from "express";
import type { AuthController } from "../controllers/AuthController";
import type { AuthMiddleware } from "../middlewares/AuthMiddleware";

export function createAuthRouter(controller: AuthController, auth: AuthMiddleware): Router {
  const router = Router();

  router.post("/login", controller.login);
  router.post("/logout", controller.logout);
  router.get("/me", auth.authenticate, controller.me);

  return router;
}
