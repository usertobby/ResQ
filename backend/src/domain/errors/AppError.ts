export interface ValidationDetail {
  field: string;
  message: string;
}

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: ValidationDetail[],
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message: string, code = "BAD_REQUEST", details?: ValidationDetail[]) {
    return new AppError(400, code, message, details);
  }

  static unauthorized(message = "Autentikasi diperlukan.", code = "UNAUTHORIZED") {
    return new AppError(401, code, message);
  }

  static forbidden(message = "Anda tidak memiliki izin untuk aksi ini.", code = "FORBIDDEN") {
    return new AppError(403, code, message);
  }

  static notFound(message = "Data tidak ditemukan.", code = "NOT_FOUND") {
    return new AppError(404, code, message);
  }

  static conflict(message: string, code = "CONFLICT") {
    return new AppError(409, code, message);
  }

  static unprocessable(
    message: string,
    code = "BUSINESS_RULE_VIOLATION",
    details?: ValidationDetail[],
  ) {
    return new AppError(422, code, message, details);
  }
}
