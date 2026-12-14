export const KATEGORI_IMAGE_MAP: Record<string, string> = {
  BAKERY: "/images/kategori-bakery.jpg",
  MKN_MATANG: "/images/kategori-siap-saji.jpg",
  BAHAN_SEGAR: "/images/kategori-buah-sayur.jpg",
  MINUMAN: "/images/kategori-minuman.jpg",
};

export function getKategoriImage(kode?: string | null, nama?: string | null): string {
  const normalizedCode = kode?.trim().toUpperCase() ?? "";
  if (normalizedCode in KATEGORI_IMAGE_MAP) {
    return KATEGORI_IMAGE_MAP[normalizedCode];
  }
  const lowerName = nama?.toLowerCase() ?? "";
  if (lowerName.includes("bakery") || lowerName.includes("roti")) return KATEGORI_IMAGE_MAP.BAKERY;
  if (lowerName.includes("sayur") || lowerName.includes("buah") || lowerName.includes("segar")) {
    return KATEGORI_IMAGE_MAP.BAHAN_SEGAR;
  }
  if (lowerName.includes("minuman") || lowerName.includes("susu") || lowerName.includes("jus")) {
    return KATEGORI_IMAGE_MAP.MINUMAN;
  }
  return KATEGORI_IMAGE_MAP.MKN_MATANG;
}
