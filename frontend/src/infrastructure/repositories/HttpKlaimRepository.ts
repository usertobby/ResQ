import type {
  CreateKlaimInput,
  KlaimDetail,
  KlaimListQuery,
  KlaimListResult,
  ReleaseOverdueResult,
} from "@/domain/klaim/KlaimContracts";
import type { KlaimPangan } from "@/domain/klaim/KlaimTypes";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";

export class HttpKlaimRepository implements IKlaimRepository {
  constructor(private readonly http: IHttpClient) {}

  list(query: KlaimListQuery): Promise<KlaimListResult> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    return this.http.request<KlaimListResult>(`/klaim${params.size ? `?${params}` : ""}`, {
      method: "GET",
    });
  }

  getById(id: number): Promise<KlaimDetail> {
    return this.http.request<KlaimDetail>(`/klaim/${id}`, { method: "GET" });
  }

  create(input: CreateKlaimInput): Promise<KlaimPangan> {
    return this.http.request<KlaimPangan>("/klaim", { method: "POST", body: input });
  }

  verify(id: number): Promise<KlaimDetail> {
    return this.http.request<KlaimDetail>(`/klaim/${id}/verifikasi`, { method: "PATCH", body: {} });
  }

  approve(id: number): Promise<KlaimDetail> {
    return this.http.request<KlaimDetail>(`/klaim/${id}/setujui`, { method: "PATCH", body: {} });
  }

  reject(id: number, alasan: string): Promise<KlaimDetail> {
    return this.http.request<KlaimDetail>(`/klaim/${id}/tolak`, {
      method: "PATCH",
      body: { alasanPenolakan: alasan },
    });
  }

  pickup(id: number): Promise<KlaimDetail> {
    return this.http.request<KlaimDetail>(`/klaim/${id}/ambil`, { method: "PATCH", body: {} });
  }

  cancel(id: number, alasan: string): Promise<KlaimDetail> {
    return this.http.request<KlaimDetail>(`/klaim/${id}/batalkan`, {
      method: "PATCH",
      body: { alasan },
    });
  }

  releaseOverdue(): Promise<ReleaseOverdueResult> {
    return this.http.request<ReleaseOverdueResult>("/klaim/release-overdue", {
      method: "POST",
      body: {},
    });
  }
}
