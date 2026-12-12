import type { Donatur, MitraPenerima } from "../../master/MasterData";
import type { AuthUserProps } from "../AuthUser";

export interface UserWithPassword extends AuthUserProps {
  passwordHash: string;
}

export interface UserProfile extends AuthUserProps {
  donatur: Donatur | null;
  mitraPenerima: MitraPenerima | null;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserWithPassword | null>;
  findById(id: number): Promise<UserProfile | null>;
}
