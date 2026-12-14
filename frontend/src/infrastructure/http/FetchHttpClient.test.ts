import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { DomainError } from "@/domain/errors/DomainError";
import { FetchHttpClient } from "./FetchHttpClient";

afterEach(() => {
  spyOn(globalThis, "fetch").mockRestore();
});

describe("FetchHttpClient", () => {
  it("mengirim JSON dengan cookie dan mengembalikan respons", async () => {
    const fetchMock = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ id: 42 }, { status: 201 }),
    );
    const client = new FetchHttpClient("http://localhost:4000/api");

    expect(await client.request("klaim", {
      method: "POST",
      body: { prioritas: "REGULER" },
      headers: { "X-Test": "nilai" },
    })).toEqual({ id: 42 });
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:4000/api/klaim", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-Test": "nilai" },
      body: JSON.stringify({ prioritas: "REGULER" }),
    });
  });

  it("mempertahankan rincian validasi dari API", async () => {
    const details = [{ field: "alasan", message: "Minimal 5 karakter" }];
    spyOn(globalThis, "fetch").mockResolvedValue(Response.json(
      { message: "Alasan wajib diisi", code: "REASON_REQUIRED", details },
      { status: 400 },
    ));

    try {
      await new FetchHttpClient("http://localhost:4000/api").request("/klaim/1/batalkan");
      expect.unreachable("Kesalahan API harus dilempar");
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect(error).toMatchObject({ status: 400, message: "Alasan wajib diisi", code: "REASON_REQUIRED", details });
    }
  });

  it("menangani respons kosong dan kesalahan non-JSON", async () => {
    const fetchMock = spyOn(globalThis, "fetch");
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    fetchMock.mockResolvedValueOnce(new Response("unavailable", { status: 503 }));
    const client = new FetchHttpClient("http://localhost:4000/api");

    expect(await client.request("/kategori-pangan/1", { method: "DELETE" })).toBeNull();
    try {
      await client.request("/health");
      expect.unreachable("Kesalahan API harus dilempar");
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect(error).toMatchObject({ status: 503, message: "Permintaan gagal dengan status 503." });
    }
  });
});
