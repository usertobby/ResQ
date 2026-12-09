export type Role = "ADMIN_FOODBANK" | "DONATUR" | "MITRA_PENERIMA";

export interface AuthUser {
  id: number;
  nama: string;
  email: string;
  role: Role;
  donaturId: number | null;
  mitraPenerimaId: number | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}
