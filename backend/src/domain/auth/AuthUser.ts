import { AppError } from "../errors/AppError";
import { ROLES, type Role } from "./Role";

export interface AuthUserProps {
  id: number;
  nama: string;
  email: string;
  role: Role;
  donaturId: number | null;
  mitraPenerimaId: number | null;
}

export class AuthUser {
  readonly id: number;
  readonly nama: string;
  readonly email: string;
  readonly role: Role;
  readonly donaturId: number | null;
  readonly mitraPenerimaId: number | null;

  constructor(props: AuthUserProps) {
    if (!Number.isInteger(props.id) || props.id <= 0) {
      throw AppError.unauthorized("Identitas pengguna tidak valid.", "INVALID_USER");
    }
    if (!ROLES.includes(props.role)) {
      throw AppError.unauthorized("Peran pengguna tidak valid.", "INVALID_ROLE");
    }
    this.id = props.id;
    this.nama = props.nama;
    this.email = props.email;
    this.role = props.role;
    this.donaturId = props.donaturId;
    this.mitraPenerimaId = props.mitraPenerimaId;
  }

  isAdmin(): boolean {
    return this.role === "ADMIN_FOODBANK";
  }

  isDonatur(): boolean {
    return this.role === "DONATUR";
  }

  isMitra(): boolean {
    return this.role === "MITRA_PENERIMA";
  }

  ownsMitra(mitraPenerimaId: number): boolean {
    return this.isAdmin() || (this.isMitra() && this.mitraPenerimaId === mitraPenerimaId);
  }

  ownsDonatur(donaturId: number): boolean {
    return this.isAdmin() || (this.isDonatur() && this.donaturId === donaturId);
  }

  toProps(): AuthUserProps {
    return {
      id: this.id,
      nama: this.nama,
      email: this.email,
      role: this.role,
      donaturId: this.donaturId,
      mitraPenerimaId: this.mitraPenerimaId,
    };
  }
}
