import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { type AppContainer, createContainer } from "./composition/container";
import { AppError } from "./domain/errors/AppError";
import { errorMiddleware } from "./presentation/http/middlewares/errorMiddleware";
import { createApiRouter } from "./presentation/http/routes/apiRouter";

export function createApp(container: AppContainer = createContainer()) {
  const app = express();

  app.use(
    cors({
      origin: container.env.FRONTEND_URL,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  app.use("/api", createApiRouter(container.controllers, container.middlewares.authMiddleware));

  app.use((_req, _res, next) => {
    next(AppError.notFound("Endpoint API tidak ditemukan."));
  });

  app.use(errorMiddleware);

  return app;
}
