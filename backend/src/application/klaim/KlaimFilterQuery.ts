import { z } from "zod";
import type { KlaimFilters } from "../../domain/klaim/KlaimPangan";
import { PRIORITAS_KLAIM, STATUS_KLAIM } from "../../domain/klaim/KlaimStateMachine";
import { idParameter } from "../common/InputValidation";

export function emptyToUndefined<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((value) => (value === "" ? undefined : value), schema.optional());
}

export const klaimFilterSchema = z.object({
  search: z.string().trim().transform((value) => value || undefined).optional(),
  status: emptyToUndefined(z.enum(STATUS_KLAIM)),
  prioritas: emptyToUndefined(z.enum(PRIORITAS_KLAIM)),
  mitraPenerimaId: emptyToUndefined(idParameter),
  kategoriId: emptyToUndefined(idParameter),
  donaturId: emptyToUndefined(idParameter),
});

export function parseKlaimFilters(query: unknown): KlaimFilters {
  return klaimFilterSchema.parse(query);
}
