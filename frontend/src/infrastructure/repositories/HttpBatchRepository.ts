import type { IBatchRepository } from "@/domain/pangan/ports/IBatchRepository";
import type { BatchFilters, BatchInput, BatchOptions, BatchPangan, KriteriaKelayakan, QcInput } from "@/domain/pangan/PanganTypes";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";

export class HttpBatchRepository implements IBatchRepository {
  constructor(private readonly http: IHttpClient) {}

  list(filters: BatchFilters): Promise<BatchPangan[]> {
    const query = new URLSearchParams();
    if (filters.search) query.set("search", filters.search);
    if (filters.kategoriId) query.set("kategoriId", String(filters.kategoriId));
    if (filters.donaturId) query.set("donaturId", String(filters.donaturId));
    if (filters.qcStatus) query.set("qcStatus", filters.qcStatus);
    return this.http.request<BatchPangan[]>(`/batch-pangan${query.size ? `?${query}` : ""}`, { method: "GET" });
  }

  create(input: BatchInput): Promise<BatchPangan> {
    return this.http.request<BatchPangan>("/batch-pangan", { method: "POST", body: input });
  }
  update(id: number, input: BatchInput): Promise<BatchPangan> {
    return this.http.request<BatchPangan>(`/batch-pangan/${id}`, { method: "PUT", body: input });
  }
  async delete(id: number): Promise<void> {
    await this.http.request<void>(`/batch-pangan/${id}`, { method: "DELETE" });
  }
  getOptions(): Promise<BatchOptions> {
    return this.http.request<BatchOptions>("/options/klaim", { method: "GET" });
  }
  getKriteria(): Promise<KriteriaKelayakan[]> {
    return this.http.request<KriteriaKelayakan[]>("/kriteria-kelayakan", { method: "GET" });
  }
  upsertQc(id: number, checks: QcInput[], qcRevision: number): Promise<BatchPangan> {
    return this.http.request<BatchPangan>(`/batch-pangan/${id}/qc`, {
      method: "PUT",
      body: checks,
      headers: { "X-QC-Revision": String(qcRevision) },
    });
  }
}
