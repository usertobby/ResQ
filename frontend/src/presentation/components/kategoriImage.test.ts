import { describe, expect, it } from "bun:test";
import { getKategoriImage } from "./kategoriImage";

describe("getKategoriImage", () => {
  it("memetakan kode dan nama kategori pangan ke foto lokal yang tepat", () => {
    expect(getKategoriImage("BAKERY")).toBe("/images/kategori-bakery.jpg");
    expect(getKategoriImage("MKN_MATANG")).toBe("/images/kategori-siap-saji.jpg");
    expect(getKategoriImage(null, "Sayur, Buah & Bahan Segar")).toBe(
      "/images/kategori-buah-sayur.jpg",
    );
    expect(getKategoriImage("MINUMAN", "Minuman & Susu Kemasan")).toBe(
      "/images/kategori-minuman.jpg",
    );
  });
});
