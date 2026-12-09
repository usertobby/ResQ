import { DomainError, type ValidationErrorDetail } from "@/domain/errors/DomainError";
import type { HttpRequestOptions, IHttpClient } from "./IHttpClient";

interface RawErrorPayload {
  message?: string;
  code?: string;
  details?: ValidationErrorDetail[];
}

export class FetchHttpClient implements IHttpClient {
  constructor(private readonly baseUrl: string) {}

  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const { body, headers, ...rest } = options;
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    const response = await fetch(`${this.baseUrl}${normalizedPath}`, {
      ...rest,
      credentials: "include",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const isJson = response.headers.get("content-type")?.includes("application/json");
    const payload = isJson ? await response.json() : null;

    if (!response.ok) {
      const err = (payload ?? {}) as RawErrorPayload;
      throw new DomainError(
        response.status,
        err.message ?? `Permintaan gagal dengan status ${response.status}.`,
        err.code,
        err.details,
      );
    }

    return payload as T;
  }
}
