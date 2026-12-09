export const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export const INTERNAL_API_URL =
  process.env.INTERNAL_API_URL ?? PUBLIC_API_URL;
