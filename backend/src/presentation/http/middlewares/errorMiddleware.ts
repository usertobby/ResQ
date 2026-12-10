import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../../../domain/errors/AppError";

function isPrismaKnownError(err: unknown): err is { code: string } {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string" &&
    (err as { code: string }).code.startsWith("P2")
  );
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (
    typeof err === "object" && err !== null &&
    "type" in err && err.type === "entity.parse.failed" &&
    "status" in err && err.status === 400
  ) {
    res.status(400).json({ code: "INVALID_JSON", message: "Format JSON tidak valid." });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      message: "Validasi input gagal.",
      code: "VALIDATION_ERROR",
      details: err.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
    return;
  }

  if (isPrismaKnownError(err)) {
    if (err.code === "P2002") {
      res.status(409).json({
        message: "Data dengan nilai unik tersebut sudah terdaftar.",
        code: "DUPLICATE_ENTRY",
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({
        message: "Data yang diminta tidak ditemukan.",
        code: "NOT_FOUND",
      });
      return;
    }
    if (err.code === "P2003") {
      res.status(409).json({
        message: "Data tidak dapat diubah atau dihapus karena masih terhubung dengan transaksi lain.",
        code: "FOREIGN_KEY_CONSTRAINT",
      });
      return;
    }
  }

  console.error("[UnhandledError]", err);
  res.status(500).json({
    message: "Terjadi kesalahan internal pada server.",
    code: "INTERNAL_SERVER_ERROR",
  });
}
