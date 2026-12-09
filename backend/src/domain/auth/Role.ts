export const ROLES = ["ADMIN_FOODBANK", "DONATUR", "MITRA_PENERIMA"] as const;
export type Role = (typeof ROLES)[number];
