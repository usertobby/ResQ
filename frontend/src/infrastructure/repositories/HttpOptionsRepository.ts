import type { IOptionsRepository } from "@/domain/options/ports/IOptionsRepository";
import type { KlaimOptions } from "@/domain/options/OptionsTypes";
import type { KriteriaKelayakan } from "@/domain/pangan/PanganTypes";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";

export class HttpOptionsRepository implements IOptionsRepository {
  constructor(private readonly http: IHttpClient) {}

  getKlaimOptions(): Promise<KlaimOptions> {
    return this.http.request<KlaimOptions>("/options/klaim", { method: "GET" });
  }

  getKriteriaKelayakan(): Promise<KriteriaKelayakan[]> {
    return this.http.request<KriteriaKelayakan[]>("/kriteria-kelayakan", { method: "GET" });
  }
}
