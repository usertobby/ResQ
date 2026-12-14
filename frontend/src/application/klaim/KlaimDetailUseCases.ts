import type { IUseCase } from "@/application/common/IUseCase";
import { DomainError } from "@/domain/errors/DomainError";
import {
  MIN_ALASAN_LENGTH,
  type KlaimDetail,
  type ReleaseOverdueResult,
} from "@/domain/klaim/KlaimContracts";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";

export interface KlaimAlasanInput {
  id: number;
  alasan: string;
}

function assertAlasan(alasan: string): string {
  const trimmed = alasan.trim();
  if (trimmed.length < MIN_ALASAN_LENGTH) {
    throw new DomainError(400, "Alasan wajib diisi.", "VALIDATION_ERROR", [
      { field: "alasan", message: `Minimal ${MIN_ALASAN_LENGTH} karakter` },
    ]);
  }
  return trimmed;
}

export class GetKlaimDetailUseCase implements IUseCase<number, KlaimDetail> {
  constructor(private readonly repository: IKlaimRepository) {}
  execute(id: number): Promise<KlaimDetail> { return this.repository.getById(id); }
}

export class VerifyKlaimUseCase implements IUseCase<number, KlaimDetail> {
  constructor(private readonly repository: IKlaimRepository) {}
  execute(id: number): Promise<KlaimDetail> { return this.repository.verify(id); }
}

export class ApproveKlaimUseCase implements IUseCase<number, KlaimDetail> {
  constructor(private readonly repository: IKlaimRepository) {}
  execute(id: number): Promise<KlaimDetail> { return this.repository.approve(id); }
}

export class PickupKlaimUseCase implements IUseCase<number, KlaimDetail> {
  constructor(private readonly repository: IKlaimRepository) {}
  execute(id: number): Promise<KlaimDetail> { return this.repository.pickup(id); }
}

export class RejectKlaimUseCase implements IUseCase<KlaimAlasanInput, KlaimDetail> {
  constructor(private readonly repository: IKlaimRepository) {}
  async execute({ id, alasan }: KlaimAlasanInput): Promise<KlaimDetail> {
    return this.repository.reject(id, assertAlasan(alasan));
  }
}

export class CancelKlaimUseCase implements IUseCase<KlaimAlasanInput, KlaimDetail> {
  constructor(private readonly repository: IKlaimRepository) {}
  async execute({ id, alasan }: KlaimAlasanInput): Promise<KlaimDetail> {
    return this.repository.cancel(id, assertAlasan(alasan));
  }
}

export class ReleaseOverdueKlaimUseCase implements IUseCase<void, ReleaseOverdueResult> {
  constructor(private readonly repository: IKlaimRepository) {}
  execute(): Promise<ReleaseOverdueResult> { return this.repository.releaseOverdue(); }
}
