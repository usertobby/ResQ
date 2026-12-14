import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import { KlaimEntity } from "../../domain/klaim/KlaimEntity";
import {
  detailSetaraPorsi,
  type DetailKlaimItem,
  type KlaimDetailRecord,
  type KlaimKuotaInfo,
} from "../../domain/klaim/KlaimPangan";
import type { AksiKlaim } from "../../domain/klaim/KlaimStateMachine";
import type { IKlaimRepository } from "../../domain/klaim/ports/IKlaimRepository";
import { batchKelayakan } from "../../domain/pangan/BatchPangan";
import { idParameter } from "../common/InputValidation";
import type { IUseCase } from "../common/IUseCase";

export interface KlaimDetailItemOutput extends Omit<DetailKlaimItem, "batch"> {
  isStokCukup: boolean;
  setaraPorsi: number;
  batch: DetailKlaimItem["batch"] & ReturnType<typeof batchKelayakan>;
}

export interface KlaimDetailOutput extends Omit<KlaimDetailRecord, "details"> {
  totalPorsi: number;
  totalUnit: number;
  kuotaHarian: KlaimKuotaInfo;
  details: KlaimDetailItemOutput[];
  allowedActions: AksiKlaim[];
}

export class GetKlaimDetailUseCase
  implements IUseCase<{ id: unknown; actor: AuthUser }, KlaimDetailOutput>
{
  constructor(private readonly repository: IKlaimRepository) {}

  async execute({ id, actor }: { id: unknown; actor: AuthUser }): Promise<KlaimDetailOutput> {
    const klaim = await this.repository.findById(idParameter.parse(id));
    if (!klaim) throw AppError.notFound("Klaim pangan tidak ditemukan.");

    if (actor.isMitra() && !actor.ownsMitra(klaim.mitraPenerimaId)) {
      throw AppError.forbidden(
        "Mitra hanya dapat mengakses klaim milik organisasinya sendiri.",
        "MITRA_SCOPE_VIOLATION",
      );
    }

    if (
      actor.isDonatur() &&
      (actor.donaturId === null || !klaim.details.some((d) => d.batch.donaturId === actor.donaturId))
    ) {
      throw AppError.forbidden(
        "Donatur hanya dapat mengakses klaim yang memuat batch miliknya.",
        "DONATUR_SCOPE_VIOLATION",
      );
    }

    const now = new Date();
    const terpakaiHariIni = await this.repository.getUsedQuotaToday(klaim.mitraPenerimaId, now);
    const details: KlaimDetailItemOutput[] = klaim.details.map((detail) => ({
      ...detail,
      isStokCukup: detail.batch.stokTersedia >= detail.jumlahPorsi,
      setaraPorsi: detailSetaraPorsi(detail),
      batch: { ...detail.batch, ...batchKelayakan(detail.batch, now) },
    }));

    const totalPorsi = details.reduce((sum, detail) => sum + detail.setaraPorsi, 0);
    const totalUnit = details.reduce((sum, detail) => sum + detail.jumlahPorsi, 0);
    const kuotaHarianPorsi = klaim.mitraPenerima.kuotaHarianPorsi;
    const allowedActions = new KlaimEntity({
      id: klaim.id,
      nomorKlaim: klaim.nomorKlaim,
      mitraPenerimaId: klaim.mitraPenerimaId,
      prioritas: klaim.prioritas,
      status: klaim.status,
    }).getAllowedActions(actor.role);

    return {
      ...klaim,
      totalPorsi,
      totalUnit,
      kuotaHarian: {
        kuotaHarianPorsi,
        terpakaiHariIni,
        sisaKuotaHariIni: Math.max(0, kuotaHarianPorsi - terpakaiHariIni),
        totalPorsiKlaimIni: totalPorsi,
        melebihiKuota: terpakaiHariIni + totalPorsi > kuotaHarianPorsi,
      },
      details,
      allowedActions,
    };
  }
}
