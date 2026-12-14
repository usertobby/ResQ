import type { IUseCase } from "@/application/common/IUseCase";
import { DomainError, type ValidationErrorDetail } from "@/domain/errors/DomainError";
import { MIN_ALASAN_LENGTH, type CreateKlaimInput } from "@/domain/klaim/KlaimContracts";
import type { KlaimPangan } from "@/domain/klaim/KlaimTypes";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";

export class CreateKlaimUseCase implements IUseCase<CreateKlaimInput, KlaimPangan> {
  constructor(private readonly repository: IKlaimRepository) {}

  execute(input: CreateKlaimInput): Promise<KlaimPangan> {
    const details: ValidationErrorDetail[] = [];

    if (input.items.length === 0) {
      details.push({ field: "items", message: "Minimal 1 item batch wajib dipilih." });
    }

    const seen = new Set<number>();
    input.items.forEach((item, index) => {
      if (!Number.isInteger(item.batchId) || item.batchId <= 0) {
        details.push({ field: `items.${index}.batchId`, message: "Batch wajib dipilih." });
      } else if (seen.has(item.batchId)) {
        details.push({ field: `items.${index}.batchId`, message: "Batch tidak boleh dipilih lebih dari sekali." });
      }
      seen.add(item.batchId);

      if (!Number.isInteger(item.jumlahPorsi) || item.jumlahPorsi < 1) {
        details.push({ field: `items.${index}.jumlahPorsi`, message: "Jumlah porsi minimal 1." });
      }
    });

    const catatan = input.catatanKebutuhan?.trim() ?? "";
    if (input.prioritas === "DARURAT" && catatan.length < MIN_ALASAN_LENGTH) {
      details.push({
        field: "catatanKebutuhan",
        message: `Alasan kebutuhan darurat wajib diisi minimal ${MIN_ALASAN_LENGTH} karakter.`,
      });
    }

    if (details.length > 0) {
      return Promise.reject(new DomainError(400, "Periksa kembali isian formulir klaim.", "VALIDATION_ERROR", details));
    }

    return this.repository.create({ ...input, catatanKebutuhan: catatan ? catatan : null });
  }
}
