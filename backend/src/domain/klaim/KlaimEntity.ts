import type { AuthUser } from "../auth/AuthUser";
import type { Role } from "../auth/Role";
import { AppError } from "../errors/AppError";
import {
  type AksiKlaim,
  KLAIM_TRANSITION_RULES,
  type PrioritasKlaim,
  type StatusKlaim,
  TERMINAL_STATUSES,
  type TransitionRule,
} from "./KlaimStateMachine";

export interface KlaimEntityProps {
  id: number;
  nomorKlaim: string;
  mitraPenerimaId: number;
  prioritas: PrioritasKlaim;
  status: StatusKlaim;
}

export class KlaimEntity {
  readonly id: number;
  readonly nomorKlaim: string;
  readonly mitraPenerimaId: number;
  readonly prioritas: PrioritasKlaim;
  readonly status: StatusKlaim;

  constructor(props: KlaimEntityProps) {
    this.id = props.id;
    this.nomorKlaim = props.nomorKlaim;
    this.mitraPenerimaId = props.mitraPenerimaId;
    this.prioritas = props.prioritas;
    this.status = props.status;
  }

  isTerminal(): boolean {
    return TERMINAL_STATUSES.has(this.status);
  }

  isDarurat(): boolean {
    return this.prioritas === "DARURAT";
  }

  requiresSmartRestockOnCancel(): boolean {
    return this.status === "DISETUJUI_DISIAPKAN";
  }

  getAllowedActions(actorRole: Role): AksiKlaim[] {
    return (Object.values(KLAIM_TRANSITION_RULES) as TransitionRule[])
      .filter((rule) => rule.from.includes(this.status) && rule.allowedRoles.includes(actorRole))
      .map((rule) => rule.aksi);
  }

  assertTransition(aksi: AksiKlaim, actor: AuthUser, reason?: string): TransitionRule {
    const rule = KLAIM_TRANSITION_RULES[aksi];

    if (!rule.allowedRoles.includes(actor.role)) {
      throw AppError.forbidden(
        `Peran ${actor.role} tidak diizinkan menjalankan aksi ${aksi}.`,
        "ROLE_NOT_ALLOWED",
      );
    }

    if (actor.isMitra() && !actor.ownsMitra(this.mitraPenerimaId)) {
      throw AppError.forbidden(
        "Mitra hanya dapat mengelola klaim milik organisasinya sendiri.",
        "MITRA_SCOPE_VIOLATION",
      );
    }

    if (this.isTerminal() || !rule.from.includes(this.status)) {
      throw AppError.conflict(
        `Transisi ${aksi} tidak diizinkan dari status ${this.status}.`,
        "INVALID_STATUS_TRANSITION",
      );
    }

    if (rule.requiresReason && (!reason || reason.trim().length < 5)) {
      throw AppError.badRequest(
        `Alasan wajib diisi minimal 5 karakter untuk aksi ${aksi}.`,
        "REASON_REQUIRED",
        [{ field: "alasan", message: "Minimal 5 karakter" }],
      );
    }

    return rule;
  }
}
