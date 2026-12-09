import { describe, expect, it } from "bun:test";
import { BatchKelayakanPolicy } from "./BatchKelayakanPolicy";

describe("BatchKelayakanPolicy (Strict Domain Policy)", () => {
  const now = new Date("2026-12-09T10:00:00.000Z");

  const allLulus = [1, 2, 3, 4].map((kriteriaId) => ({
    id: kriteriaId,
    batchId: 1,
    kriteriaId,
    hasil: "LULUS" as const,
    diperiksaOlehId: 1,
    diperiksaPada: now.toISOString(),
  }));

  it("mendeteksi kedaluwarsa dan rawan basi (<= 3 jam)", () => {
    expect(BatchKelayakanPolicy.isExpired("2026-12-09T09:00:00.000Z", now)).toBe(true);
    expect(BatchKelayakanPolicy.isRawanBasi("2026-12-09T12:00:00.000Z", now)).toBe(true);
    expect(BatchKelayakanPolicy.isRawanBasi("2026-12-09T16:00:00.000Z", now)).toBe(false);
  });

  it("menentukan kelayakan klaim berdasarkan stok, batas konsumsi, dan 4 QC LULUS", () => {
    expect(
      BatchKelayakanPolicy.isLayakKlaim(
        { stokTersedia: 5, batasKonsumsi: "2026-12-09T18:00:00.000Z", hasilQc: allLulus },
        now,
      ),
    ).toBe(true);

    expect(
      BatchKelayakanPolicy.isLayakKlaim(
        { stokTersedia: 5, batasKonsumsi: "2026-12-09T09:00:00.000Z", hasilQc: allLulus },
        now,
      ),
    ).toBe(false);

    expect(
      BatchKelayakanPolicy.isLayakKlaim(
        { stokTersedia: 5, batasKonsumsi: "2026-12-09T18:00:00.000Z", hasilQc: [] },
        now,
      ),
    ).toBe(false);
  });

  it("memformat sisa waktu konsumsi dengan akurat", () => {
    expect(BatchKelayakanPolicy.formatSisaWaktu("2026-12-09T09:30:00.000Z", now)).toBe(
      "Kedaluwarsa",
    );
    expect(BatchKelayakanPolicy.formatSisaWaktu("2026-12-09T10:45:00.000Z", now)).toBe(
      "45 menit lagi",
    );
    expect(BatchKelayakanPolicy.formatSisaWaktu("2026-12-09T15:00:00.000Z", now)).toBe(
      "5 jam lagi",
    );
  });
});
