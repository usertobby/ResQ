import type { IMasterRepository } from "@/domain/master/ports/IMasterRepository";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";

export class HttpMasterRepository<T extends { id: number }> implements IMasterRepository<T> {
  constructor(private readonly http: IHttpClient, private readonly endpoint: string) {}
  list(): Promise<T[]> { return this.http.request<T[]>(this.endpoint, { method: "GET" }); }
  create(input: Omit<T, "id">): Promise<T> {
    return this.http.request<T>(this.endpoint, { method: "POST", body: input });
  }
  update(id: number, input: Omit<T, "id">): Promise<T> {
    return this.http.request<T>(`${this.endpoint}/${id}`, { method: "PUT", body: input });
  }
  async delete(id: number): Promise<void> {
    await this.http.request<void>(`${this.endpoint}/${id}`, { method: "DELETE" });
  }
}
