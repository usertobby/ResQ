import { z } from "zod";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import type { KlaimDetailRecord } from "../../domain/klaim/KlaimPangan";
import { PRIORITAS_KLAIM } from "../../domain/klaim/KlaimStateMachine";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import { positiveInt } from "../common/InputValidation";
import type { IUseCase } from "../common/IUseCase";

const klaimItemInput = z.object({
  batchId: positiveInt,
  jumlahPorsi: positiveInt,
});

const baseCreateKlaim = z.object({
  prioritas: z.enum(PRIORITAS_KLAIM).default("REGULER"),
  catatanKebutuhan: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((val) => val || null),
  items: z
    .array(klaimItemInput)
    .min(1, "Minimal 1 item batch wajib dipilih.")
    .refine(
      (items) => new Set(items.map((item) => item.batchId)).size === items.length,
      "Batch tidak boleh duplikat dalam satu klaim.",
    ),
});

const adminCreateKlaim = baseCreateKlaim.extend({ mitraPenerimaId: positiveInt });

export class CreateKlaimUseCase
  implements IUseCase<{ body: unknown; actor: AuthUser }, KlaimDetailRecord>
{
  constructor(private readonly repository: IKlaimRepository) {}

  async execute({
    body,
    actor,
  }: {
    body: unknown;
    actor: AuthUser;
  }): Promise<KlaimDetailRecord> {
    if (!actor.isAdmin() && !actor.isMitra()) {
      throw AppError.forbidden(
        "Hanya admin atau mitra penerima yang dapat mengajukan klaim.",
        "ROLE_NOT_ALLOWED",
      );
    }

    if (actor.isAdmin()) {
      const data = adminCreateKlaim.parse(body);
      return this.repository.create({ ...data, pemohonId: actor.id });
    }

    if (actor.mitraPenerimaId === null) throw AppError.forbidden();
    const data = baseCreateKlaim.parse(body);
    return this.repository.create({
      ...data,
      mitraPenerimaId: actor.mitraPenerimaId,
      pemohonId: actor.id,
    });
  }
}
