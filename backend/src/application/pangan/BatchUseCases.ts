import { z } from "zod";
import type { AuthUser } from "../../domain/auth/AuthUser";
import { AppError } from "../../domain/errors/AppError";
import {
  assertBatchDates,
  batchKelayakan,
  HASIL_QC,
  JUMLAH_KRITERIA_QC,
  QC_STATUS,
  SATUAN_PANGAN,
  type BatchPangan,
} from "../../domain/pangan/BatchPangan";
import type { IBatchPanganRepository } from "../../domain/pangan/ports/IBatchPanganRepository";
import { idParameter, positiveInt, requiredText } from "../common/InputValidation";
import type { IUseCase } from "../common/IUseCase";

const batchQuery = z.object({
  search: z.string().trim().optional(),
  kategoriId: idParameter.optional(),
  donaturId: idParameter.optional(),
  layakOnly: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  qcStatus: z.enum(QC_STATUS).optional(),
});

const isoDate = z.string().datetime({ offset: true }).transform((value) => new Date(value));
const batchFields = z.object({
  kodeBatch: requiredText,
  namaPangan: requiredText,
  kategoriId: positiveInt,
  stokAwal: positiveInt,
  stokMinimum: z.number().int().min(0).max(2147483647),
  satuan: z.enum(SATUAN_PANGAN),
  porsiPerSatuan: positiveInt.max(1000).default(1),
  waktuDiterima: isoDate.optional(),
  batasKonsumsi: isoDate,
});

const adminBatchInput = batchFields.extend({ donaturId: positiveInt });

const qcChecks = z.array(z.object({
  kriteriaId: positiveInt,
  hasil: z.enum(HASIL_QC),
})).length(JUMLAH_KRITERIA_QC).refine(
  (items) => new Set(items.map((item) => item.kriteriaId)).size === items.length,
  "Kriteria QC tidak boleh duplikat.",
);

const qcBody = z.object({
  checks: qcChecks,
  suhuPenyimpanan: z.number().finite().min(-40).max(100),
  caraPenyimpanan: requiredText.pipe(z.string().min(3).max(200)),
  catatanQc: requiredText.pipe(z.string().min(5).max(500)),
});

const qcRevisionHeader = z.object({
  "X-QC-Revision": z.string().regex(/^\d+$/).transform(Number).pipe(
    z.number().int().min(0).max(2147483647),
  ),
});

type BatchOutput = BatchPangan & ReturnType<typeof batchKelayakan>;
type BatchAction = { id: unknown; actor: AuthUser };
type BatchMutation = BatchAction & { body: unknown };
type QcMutation = BatchMutation & { qcRevision: unknown };

function parseBatch(body: unknown, actor: AuthUser) {
  const parsed = actor.isAdmin()
    ? adminBatchInput.parse(body)
    : (() => {
        if (!actor.isDonatur() || actor.donaturId === null) throw AppError.forbidden();
        return { ...batchFields.parse(body), donaturId: actor.donaturId };
      })();
  return {
    ...parsed,
    porsiPerSatuan: parsed.satuan === "Porsi" ? 1 : parsed.porsiPerSatuan,
  };
}

function withFlags(batch: BatchPangan, now = new Date()): BatchOutput {
  return { ...batch, ...batchKelayakan(batch, now) };
}

export class ListBatchPanganUseCase
  implements IUseCase<{ query: unknown; actor: AuthUser }, BatchOutput[]>
{
  constructor(private readonly repository: IBatchPanganRepository) {}

  async execute({ query, actor }: { query: unknown; actor: AuthUser }): Promise<BatchOutput[]> {
    const filters = batchQuery.parse(query);
    if (actor.isDonatur()) {
      if (actor.donaturId === null) throw AppError.forbidden();
      if (filters.donaturId !== undefined && filters.donaturId !== actor.donaturId) return [];
      filters.donaturId = actor.donaturId;
    }

    const rows = await this.repository.list({
      search: filters.search,
      kategoriId: filters.kategoriId,
      donaturId: filters.donaturId,
    });
    const now = new Date();
    const layakOnly = actor.isMitra() || filters.layakOnly;
    return rows.map((row) => withFlags(row, now)).filter(
      (row) => (!layakOnly || row.isLayakKlaim) &&
        (!filters.qcStatus || row.qcStatus === filters.qcStatus),
    );
  }
}

export class GetBatchPanganUseCase implements IUseCase<BatchAction, BatchOutput> {
  constructor(private readonly repository: IBatchPanganRepository) {}

  async execute({ id, actor }: BatchAction): Promise<BatchOutput> {
    const batch = await this.repository.findById(idParameter.parse(id));
    if (!batch) throw AppError.notFound("Batch pangan tidak ditemukan.");
    if (actor.isDonatur() && !actor.ownsDonatur(batch.donaturId)) throw AppError.forbidden();

    const output = withFlags(batch);
    if (actor.isMitra() && !output.isLayakKlaim) {
      throw AppError.notFound("Batch pangan tidak ditemukan di katalog.");
    }
    return output;
  }
}

export class CreateBatchPanganUseCase
  implements IUseCase<{ body: unknown; actor: AuthUser }, BatchOutput>
{
  constructor(private readonly repository: IBatchPanganRepository) {}

  async execute({ body, actor }: { body: unknown; actor: AuthUser }): Promise<BatchOutput> {
    const data = parseBatch(body, actor);
    const waktuDiterima = data.waktuDiterima ?? new Date();
    assertBatchDates(data.batasKonsumsi, waktuDiterima);
    return withFlags(await this.repository.create({ ...data, waktuDiterima }));
  }
}

export class UpdateBatchPanganUseCase implements IUseCase<BatchMutation, BatchOutput> {
  constructor(private readonly repository: IBatchPanganRepository) {}

  async execute({ id, body, actor }: BatchMutation): Promise<BatchOutput> {
    const data = parseBatch(body, actor);
    return withFlags(await this.repository.update(idParameter.parse(id), data, actor));
  }
}

export class DeleteBatchPanganUseCase implements IUseCase<BatchAction, void> {
  constructor(private readonly repository: IBatchPanganRepository) {}

  async execute({ id, actor }: BatchAction): Promise<void> {
    if (!actor.isAdmin() && !actor.isDonatur()) throw AppError.forbidden();
    await this.repository.delete(idParameter.parse(id), actor);
  }
}

export class UpsertBatchQcUseCase implements IUseCase<QcMutation, BatchOutput> {
  constructor(private readonly repository: IBatchPanganRepository) {}

  async execute({ id, body, actor, qcRevision }: QcMutation): Promise<BatchOutput> {
    if (!actor.isAdmin()) throw AppError.forbidden();
    if (qcRevision === undefined) {
      throw new AppError(428, "QC_REVISION_REQUIRED", "Header X-QC-Revision wajib diisi.");
    }
    const { "X-QC-Revision": revision } = qcRevisionHeader.parse({ "X-QC-Revision": qcRevision });
    const qc = qcBody.parse(body);
    return withFlags(await this.repository.upsertQc(idParameter.parse(id), qc, actor.id, revision));
  }
}
